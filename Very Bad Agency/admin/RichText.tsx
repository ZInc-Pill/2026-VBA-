import { useEffect, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import type { DocumentNode } from './model';
import { CmsImage, CmsTable, CmsTableRow, CmsTableCell, CmsTableHeader } from './editorNodes';

export function RichText({ value, onChange, readOnly = false, images = [] }: { value: DocumentNode; onChange?: (value: DocumentNode) => void; readOnly?: boolean; images?: {id:string;label:string}[] }) {
  const [linkOpen,setLinkOpen]=useState(false); const [href,setHref]=useState('https://');
  const [imageId,setImageId]=useState('');const [caption,setCaption]=useState('');const [tableCaption,setTableCaption]=useState('');
  const editor = useEditor({
    extensions: [StarterKit.configure({ heading: { levels: [2, 3] }, code: false, codeBlock: false, underline: false,
      link: { openOnClick: false, autolink: false, linkOnPaste: false, protocols: ['https'], HTMLAttributes: { rel: 'noopener noreferrer', target: '_blank', class: null } } }),CmsImage,CmsTable,CmsTableRow,CmsTableCell,CmsTableHeader],
    content: value, editable: !readOnly,
    onUpdate: ({ editor }) => onChange?.(editor.getJSON() as DocumentNode),
  });
  useEffect(() => { if (editor && JSON.stringify(editor.getJSON()) !== JSON.stringify(value)) editor.commands.setContent(value, { emitUpdate: false }); }, [editor, value]);
  useEffect(()=>{editor?.setEditable(!readOnly,false);},[editor,readOnly]);
  if (!editor) return null;
  const link = () => {
    if (href === '') editor.chain().focus().unsetLink().run();
    else if (href && /^(https:\/\/|\/[^/])/.test(href)) editor.chain().focus().setLink({ href }).run();
    setLinkOpen(false);
  };
  return <div className="cms-richtext">
    {!readOnly && <div className="cms-toolbar" aria-label="Rich-text formatting">
      <button type="button" onClick={() => editor.chain().focus().toggleBold().run()}>Bold</button>
      <button type="button" onClick={() => editor.chain().focus().toggleItalic().run()}>Italic</button>
      <button type="button" onClick={() => editor.chain().focus().setParagraph().run()}>Paragraph</button>
      <button type="button" onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>Heading 2</button>
      <button type="button" onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>Heading 3</button>
      <button type="button" onClick={() => editor.chain().focus().toggleBulletList().run()}>Bullet list</button>
      <button type="button" onClick={() => editor.chain().focus().toggleOrderedList().run()}>Numbered list</button>
      <button type="button" onClick={() => editor.chain().focus().toggleBlockquote().run()}>Quote</button>
      <button type="button" onClick={()=>setLinkOpen(!linkOpen)}>Link</button>
      <button type="button" onClick={() => editor.chain().focus().undo().run()}>Undo</button>
      <button type="button" onClick={() => editor.chain().focus().redo().run()}>Redo</button>
    </div>}
    {linkOpen && <div className="cms-toolbar"><label>HTTPS or internal link (empty removes link)<input value={href} onChange={e=>setHref(e.target.value)}/></label><button type="button" onClick={link}>Apply link</button></div>}
    {!readOnly&&<details className="cms-insert"><summary>Insert image or table</summary><label>Selected article media<select value={imageId} onChange={e=>setImageId(e.target.value)}><option value="">Choose media</option>{images.map(m=><option key={m.id} value={m.id}>{m.label}</option>)}</select></label><label>Inline image caption<input value={caption} onChange={e=>setCaption(e.target.value)}/></label><button type="button" disabled={!imageId} onClick={()=>editor.chain().focus().insertContent({type:'image',attrs:{mediaId:imageId,caption}}).run()}>Insert selected image</button><label>Table caption<input value={tableCaption} onChange={e=>setTableCaption(e.target.value)}/></label><button type="button" onClick={()=>editor.chain().focus().insertContent({type:'table',attrs:{caption:tableCaption},content:[{type:'tableRow',content:[0,1].map(()=>({type:'tableHeader',content:[{type:'paragraph'}]}))},{type:'tableRow',content:[0,1].map(()=>({type:'tableCell',content:[{type:'paragraph'}]}))}]}).run()}>Insert editable 2-column table</button><p>Table cells are editable. Select the table and delete to remove it. Larger tables can be supplied through the validated article API.</p></details>}
    <EditorContent editor={editor} />
  </div>;
}
