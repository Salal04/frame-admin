// One look for every email. Tables and inline styles, because email apps ignore most CSS.
const TONE = { info: '#4560e6', good: '#0b7a5d', warn: '#a86500', bad: '#c02a50' }
const esc = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

export function template({ tone = 'info', title, text, quote, button, path = '' }, site) {
  // the image and buttons need a full address, also when FRAME_URL was typed without https://
  const base = site ? (/^https?:\/\//.test(site) ? site : 'https://' + site).replace(/\/+$/, '') : ''
  const c = TONE[tone], link = base ? base + path : ''
  const font = "font-family:Fredoka,'Trebuchet MS',Arial,sans-serif"
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"></head>
<body style="margin:0;padding:0;background:#e7e2f8">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#e7e2f8"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#f3f0ff;border-radius:28px;overflow:hidden;font-family:Figtree,Arial,sans-serif;color:#2a2550">
<tr><td align="center" bgcolor="${c}" style="background:${c};padding:26px 20px 18px">
${base ? `<img src="${esc(base)}/mail-bot.png" width="112" height="112" alt="Frame AI robot" style="display:block;background:#f3f0ff;border-radius:56px;padding:8px">` : ''}
<div style="${font};font-size:18px;font-weight:600;color:#ffffff;padding-top:10px">Frame AI</div></td></tr>
<tr><td style="padding:28px 28px 8px;text-align:center">
<h1 style="${font};font-size:26px;line-height:1.2;margin:0 0 12px">${esc(title)}</h1>
<p style="font-size:16px;line-height:1.6;color:#5b5683;margin:0;word-break:break-word">${esc(text)}</p>
${quote ? `<div style="margin-top:18px;padding:14px 18px;background:#ffffff;border-left:5px solid ${c};border-radius:14px;text-align:left;font-size:15px;line-height:1.5;white-space:pre-wrap;word-break:break-word">${esc(quote)}</div>` : ''}
${button && link ? `<a href="${esc(link)}" style="display:inline-block;margin-top:24px;padding:14px 32px;background:#4560e6;color:#ffffff;border-radius:999px;text-decoration:none;font-weight:700;${font}">${esc(button)}</a>` : ''}
</td></tr>
<tr><td style="padding:24px 28px;text-align:center;font-size:12px;color:#5b5683">You got this email because you have a Frame AI account or asked for one.</td></tr>
</table></td></tr></table></body></html>`
  return { html, text: [title, text, quote, link].filter(Boolean).join('\n\n') }
}
