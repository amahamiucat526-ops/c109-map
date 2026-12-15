// A4 portrait. Canvas artwork uses a top-left origin; PDF widgets use bottom-left.
const W = 595.28, H = 841.89;
const pt = n => n.toFixed(2);
const imageType = 'image/jpeg';

function checkbox({x, y, size, checked}) {
  if (![x, y, size].every(Number.isFinite) || size <= 0 ||
      x < 0 || y < 0 || x + size > W || y + size > H) {
    throw new Error('勾选框超出纸张范围。');
  }
  const rect = [x, H-y-size, x+size, H-y].map(pt).join(' ');
  // A blank outline survives printers that omit form annotations entirely.
  const border = size/16;
  const box = [x+border/2, H-y-size+border/2, size-border, size-border].map(pt).join(' ');
  return {rect, box, border:pt(border), state: checked ? '/Yes' : '/Off'};
}

// Only the compressed image and widget coordinates survive each addPage().
// Form labels and all other PDF syntax below use ASCII, so offsets are byte counts.
export function pdfWriter() {
  const pages = [];
  async function addPage(canvas, checks = []) {
    const {width, height} = canvas;
    if (!width || !height) throw new Error('页面尺寸无效。');
    const page = {width, height, fields: checks.map(checkbox)};
    pages.push(page);
    const jpeg = canvas.convertToBlob ?
      await canvas.convertToBlob({type:imageType, quality:0.94}) :
      await new Promise(resolve => canvas.toBlob(resolve, imageType, 0.94));
    if (!jpeg?.size || jpeg.type !== imageType) throw new Error('页面生成失败，请减少导出页数后重试。');
    page.jpeg = jpeg;
  }

  function finish() {
    if (!pages.length || pages.some(p => !p.jpeg)) throw new Error('请先生成完整的页面。');
    const parts = [], offsets = [0], fields = [], kids = [];
    let length = 0;
    function write(part) {
      parts.push(part);
      length += typeof part === 'string' ? part.length : part.size ?? part.byteLength;
    }
    const reserve = () => offsets.push(0)-1;
    const ref = id => id+' 0 R';
    function object(id, dict, stream) {
      offsets[id] = length;
      write(id+' 0 obj\n<< '+dict);
      if (stream !== undefined) {
        write(' /Length '+(stream.size ?? stream.length)+' >>\nstream\n');
        write(stream);
        write('\nendstream');
      } else write(' >>');
      write('\nendobj\n');
    }

    write('%PDF-1.7\n%');
    write(Uint8Array.of(226,227,207,211,10));
    const root = reserve(), tree = reserve();
    // One pair of vector appearances is shared by every independently named field.
    let appearance = '';
    if (pages.some(p => p.fields.length)) {
      const off = reserve(), on = reserve();
      const form = '/Type /XObject /Subtype /Form /BBox [0 0 16 16] /Resources << >>';
      const frame = '1 g 0.22 G 1 w 0.5 0.5 15 15 re B';
      object(off, form, frame);
      object(on, form, frame+' 0.08 G 2 w 1 J 1 j 3.6 8 m 6.8 4.6 l 12.5 11.8 l S');
      appearance = '/AP << /N << /Off '+ref(off)+' /Yes '+ref(on)+' >> >>';
    }
    for (const {width, height, jpeg, fields:checks} of pages) {
      const page = reserve(), image = reserve(), contents = reserve(), widgets = [];
      kids.push(ref(page));
      object(image, '/Type /XObject /Subtype /Image /Width '+width+' /Height '+height+
        ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode', jpeg);
      const outlines = checks.map(({box,border}) => border+' w '+box+' re S').join('\n');
      object(contents, '', 'q '+W+' 0 0 '+H+' 0 0 cm /Sheet Do Q\n0.22 G\n'+outlines);
      for (const {rect, state, border} of checks) {
        // A single indirect object is both the field and its printable widget.
        const id = reserve();
        widgets.push(ref(id));
        fields.push(ref(id));
        object(id, '/Type /Annot /Subtype /Widget /F 4 /FT /Btn /T (check_'+fields.length+')'+
          ' /MK << /BC [0.22] /BG [1] >> /BS << /W '+border+' /S /S >>'+
          ' /P '+ref(page)+' /Rect ['+rect+'] /V '+state+' /AS '+state+' /DV '+state+' '+appearance);
      }
      object(page, '/Type /Page /Parent '+ref(tree)+' /MediaBox [0 0 '+W+' '+H+']'+
        ' /Resources << /XObject << /Sheet '+ref(image)+' >> >> /Contents '+ref(contents)+
        (widgets.length ? ' /Annots ['+widgets.join(' ')+']' : ''));
    }
    object(tree, '/Type /Pages /Count '+kids.length+' /Kids ['+kids.join(' ')+']');
    object(root, '/Type /Catalog /Pages '+ref(tree)+
      (fields.length ? ' /AcroForm << /Fields ['+fields.join(' ')+'] >>' : ''));
    const xref = length;
    write('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
    for (const offset of offsets.slice(1)) write(String(offset).padStart(10,'0')+' 00000 n \n');
    write('trailer\n<< /Size '+offsets.length+' /Root '+ref(root)+' >>\nstartxref\n'+xref+'\n%%EOF\n');
    return new Blob(parts, {type:'application/pdf'});
  }
  return {addPage, finish};
}
