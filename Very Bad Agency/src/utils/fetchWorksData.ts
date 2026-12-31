// Fetch and parse works data from Google Sheets
export interface WorkProject {
  project_name: string;
  image_url: string;
  website_url: string;
  category: string;
  description: string;
}

const GOOGLE_SHEETS_CSV_URL =
  "https://docs.google.com/spreadsheets/d/17wCH3qADG09DiWGX4zWyPnirxeHCLV7_vCpLXb4Bp4U/export?format=csv&gid=0";

// Convert GitHub /blob/ URLs to raw.githubusercontent.com
const convertGitHubUrl = (url: string): string => {
  if (!url) return url;

  const blobMatch = url.match(/https:\/\/github\.com\/([^\/]+)\/([^\/]+)\/blob\/([^\/]+)\/(.+)/);
  if (blobMatch) {
    const [, owner, repo, branch, filepath] = blobMatch;
    const cleanFilepath = filepath.replace(/\?raw=true$/, '');
    return `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${cleanFilepath}`;
  }

  return url.replace(/\?raw=true$/, '');
};

// Only absolute http(s) URLs may reach links and images.
const safeUrl = (value: string): string => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? value : '';
  } catch {
    return '';
  }
};

// RFC 4180 CSV: quoted commas, escaped quotes, and line breaks inside fields.
const parseCSV = (text: string): string[][] => {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  const source = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (quoted) {
      if (char !== '"') field += char;
      else if (source[i + 1] === '"') { field += '"'; i++; }
      else quoted = false;
    } else if (char === '"' && field === '') quoted = true;
    else if (char === ',') { row.push(field.trim()); field = ''; }
    else if (char === '\n' || char === '\r') {
      if (char === '\r' && source[i + 1] === '\n') i++;
      row.push(field.trim()); rows.push(row); row = []; field = '';
    } else field += char;
  }
  if (field || row.length) { row.push(field.trim()); rows.push(row); }
  return rows;
};

export const parseWorksCSV = (csvText: string): WorkProject[] => {
  const [headers, ...rows] = parseCSV(csvText);
  const columns = ['Title', 'Image_Source', 'Redirect_Link', 'Category', 'Description'].map(name => {
    const index = headers?.indexOf(name) ?? -1;
    if (index < 0) throw new Error(`Works sheet is missing the "${name}" column`);
    return index;
  });
  return rows.flatMap(row => {
    const [title, image, link, category, description] = columns.map(index => row[index] ?? '');
    // Skip empty rows
    if (!title && !image && !link) return [];
    return [{
      project_name: title,
      image_url: safeUrl(convertGitHubUrl(image)),
      website_url: safeUrl(link),
      category,
      description,
    }];
  });
};

export const fetchWorksData = async (): Promise<WorkProject[]> => {
  try {
    const response = await fetch(GOOGLE_SHEETS_CSV_URL, {
      cache: 'no-store', // Always fetch fresh data
      headers: {
        'Cache-Control': 'no-cache',
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch works data');
    }

    return parseWorksCSV(await response.text());
  } catch (error) {
    console.error('Error fetching works data:', error);
    // No fallback projects: the sheet is the only source
    return [];
  }
};
