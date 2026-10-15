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

// Parse CSV line handling quoted fields
const parseCSVLine = (line: string): string[] => {
  const values: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      values.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  values.push(current);

  return values.map(v => v.replace(/^"|"$/g, '').trim());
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

    const csvText = await response.text();
    const lines = csvText.trim().split('\n');

    if (lines.length < 2) {
      return [];
    }

    const headers = lines[0].split(',').map(h => h.trim());
    const titleIdx = headers.findIndex(h => h === 'Title');
    const imageIdx = headers.findIndex(h => h === 'Image_Source');
    const linkIdx = headers.findIndex(h => h === 'Redirect_Link');
    const categoryIdx = headers.findIndex(h => h === 'Category');
    const descIdx = headers.findIndex(h => h === 'Description');

    const projects: WorkProject[] = [];

    for (let i = 1; i < lines.length; i++) {
      const values = parseCSVLine(lines[i]);

      const title = values[titleIdx]?.trim() || '';
      const imageUrl = values[imageIdx]?.trim() || '';
      const websiteUrl = values[linkIdx]?.trim() || '';
      const category = values[categoryIdx]?.trim() || '';
      const description = values[descIdx]?.trim() || '';

      // Skip empty rows
      if (!title && !imageUrl && !websiteUrl) continue;

      projects.push({
        project_name: title,
        image_url: convertGitHubUrl(imageUrl),
        website_url: websiteUrl,
        category: category,
        description: description
      });
    }

    return projects;
  } catch (error) {
    console.error('Error fetching works data:', error);
    // Return fallback static data if fetch fails
    return [];
  }
};
