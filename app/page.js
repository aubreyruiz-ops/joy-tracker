'use client'
import React, { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'

const fmt = n => '$' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const today = () => new Date().toISOString().slice(0, 10)
const evtDateLabel = e => e.end_date && e.end_date !== e.date ? `${e.date} – ${e.end_date}` : e.date

const pdfTh = cells => cells.map(c=>`<th style="padding:8px 12px;text-align:left;background:#f9f9fb;font-size:11px;text-transform:uppercase;letter-spacing:0.06em;color:#888;border-bottom:1px solid #e8e6e0;">${c}</th>`).join('')
const pdfTd = cells => cells.map(c=>`<td style="padding:9px 12px;border-bottom:1px solid #f0ede8;font-size:13px;">${c}</td>`).join('')
const pdfTbl = (headers, rows, foot) => `<table style="width:100%;border-collapse:collapse;border:1px solid #e8e6e0;border-radius:10px;overflow:hidden;margin-bottom:28px;"><thead><tr>${pdfTh(headers)}</tr></thead><tbody>${rows}${foot||''}</tbody></table>`
const pdfStat = (label, value, color) => `<div style="background:#f9f9fb;border-radius:10px;padding:14px 16px;border:1px solid #e8e6e0;"><div style="font-size:10px;text-transform:uppercase;letter-spacing:0.06em;color:#aaa;margin-bottom:6px;">${label}</div><div style="font-size:20px;font-weight:800;color:${color||'#111118'};">${value}</div></div>`
const pdfLink = url => url ? `<a href="${String(url).replace(/"/g,'&quot;')}" target="_blank" rel="noopener" style="color:#330066;text-decoration:underline;">View</a>` : '—'
const openPdfWindow = html => {
  const win = window.open('','_blank')
  if (!win) { alert('Please allow popups for this site to use the export feature.'); return }
  win.document.write(html)
  win.document.close()
}
const fmtTime = ts => {
  if (!ts) return '—'
  const d = new Date(ts)
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' at ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

const C = {
  purple: '#330066',
  purpleLight: '#F5EEFF',
  purpleMid: '#6B21A8',
  white: '#FFFFFF',
  offWhite: '#F9F9FB',
  cream: '#FAF8F5',
  ink: '#111118',
  inkMid: '#444455',
  inkLight: '#888899',
  inkFaint: '#BBBBCC',
  border: '#EBEBF0',
  borderLight: '#F3F3F7',
  shadow: '0 2px 12px rgba(51,0,102,0.06)',
  shadowMd: '0 4px 24px rgba(51,0,102,0.10)',
  green: '#059669', greenLight: '#ECFDF5',
  red: '#DC2626', redLight: '#FEF2F2',
  amber: '#B45309', amberLight: '#FFFBEB',
  blue: '#1D4ED8', blueLight: '#EFF6FF',
}

const inputSt = {
  width: '100%', fontSize: 14, fontFamily: 'inherit', padding: '10px 14px',
  border: `1.5px solid ${C.border}`, borderRadius: 12, background: C.white,
  color: C.ink, boxSizing: 'border-box', outline: 'none',
  transition: 'border-color 0.15s',
}

// ── Static components (outside App to prevent re-render focus loss) ───────────

const JoyLogoDark = ({ size = 28 }) => (
  <svg width={size * 1.59} height={size} viewBox="0 0 148 93" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M18.6032 71.2595C18.6881 71.0957 18.8298 70.9693 19.0012 70.9043C23.777 68.6141 27.8447 61.652 32.0576 43.6969C32.2661 42.7953 32.9924 39.5851 33.8962 35.5906C35.7475 27.4081 38.3434 15.9345 38.7583 14.2725C42.6262 -2.96803 55.9186 -0.439658 60.0952 1.11767C60.2092 1.16059 60.3111 1.23106 60.3918 1.3229C60.4726 1.41474 60.5298 1.52516 60.5585 1.64449C60.5872 1.76382 60.5864 1.88842 60.5563 2.00739C60.5262 2.12635 60.4676 2.23605 60.3857 2.32689C58.9875 3.92086 57.335 7.89663 55.0833 17.3689C53.8848 22.4073 49.5266 40.5272 47.9468 47.0863C43.3525 66.3423 28.7889 71.6555 19.3644 72.3517C19.183 72.3769 18.9987 72.3337 18.8468 72.2304C18.695 72.1271 18.5862 71.971 18.5412 71.7919C18.4963 71.6128 18.5184 71.4232 18.6032 71.2595Z" fill="#330066"/>
    <path d="M142.428 19.9888C148.221 21.8576 148.149 28.087 147.295 32.0994C145.796 38.3947 143.399 44.4368 140.177 50.0361C140.09 50.1923 139.951 50.3121 139.785 50.3741C139.619 50.4362 139.436 50.4362 139.27 50.3744C139.103 50.3126 138.964 50.1928 138.877 50.0368C138.791 49.8807 138.762 49.6986 138.797 49.5231C139.807 43.039 138.521 36.4029 135.165 30.7802C130.552 23.1585 138.306 18.6514 142.428 19.9888Z" fill="#330066"/>
    <path d="M102.751 25.6501C107.145 21.2896 121.945 12.9533 127.302 35.3789C129.423 43.8205 129.315 52.6756 126.989 61.0622C124.664 69.4488 120.201 77.0744 114.046 83.1797C113.926 83.2871 113.775 83.3537 113.616 83.3699C113.456 83.3862 113.296 83.3512 113.157 83.27C113.018 83.1889 112.908 83.0656 112.843 82.9178C112.778 82.77 112.76 82.6052 112.793 82.4468C117.078 66.1956 114.409 27.2991 103.205 26.9326C103.064 26.9194 102.929 26.8657 102.817 26.778C102.705 26.6902 102.62 26.5721 102.573 26.4373C102.525 26.3026 102.517 26.157 102.548 26.0175C102.58 25.8781 102.65 25.7506 102.751 25.6501Z" fill="#330066"/>
    <path d="M106.165 88.0715C106.336 88.035 106.515 88.0608 106.67 88.1442C106.824 88.2276 106.944 88.3634 107.01 88.5276C107.075 88.6917 107.08 88.8738 107.025 89.0417C106.97 89.2097 106.859 89.3527 106.71 89.4456C103.381 91.9224 99.3102 93.1707 95.1785 92.9817C84.2831 92.487 83.8291 83.8209 87.0251 79.7535C88.7446 77.7368 91.0516 76.3196 93.6168 75.7045C93.7383 75.6907 93.8613 75.7073 93.975 75.7529C94.0886 75.7985 94.1893 75.8716 94.2683 75.9657C94.3473 76.0599 94.402 76.1722 94.4278 76.2928C94.4535 76.4134 94.4494 76.5386 94.4159 76.6572C92.9813 81.4757 96.6676 89.7754 106.165 88.0715Z" fill="#330066"/>
    <path fillRule="evenodd" clipRule="evenodd" d="M61.3845 28.7281C67.3615 23.5257 74.9733 20.6303 82.8667 20.5567C95.1967 20.5567 104.04 28.5083 104.04 40.7104C103.886 45.2095 102.82 49.6292 100.909 53.6971C98.9978 57.765 96.2813 61.395 92.9268 64.3635C87.1036 69.534 79.6194 72.3982 71.8623 72.4249C59.1147 72.4249 50.362 64.3635 50.362 52.0514C50.5649 47.6186 51.6446 43.2716 53.5376 39.2661C55.4306 35.2606 58.0986 31.6777 61.3845 28.7281ZM74.2048 67.6797C80.9237 64.107 85.4635 46.7382 86.208 43.8617C87.1704 40.5272 90.0577 20.4651 80.4334 25.1921C73.9602 28.4489 69.549 44.7978 68.5208 48.6084L68.4121 49.0101C67.1954 53.8469 64.4897 72.7364 74.2048 67.6797Z" fill="#330066"/>
    <path d="M2.60361 66.0857C2.69221 66.2091 2.81591 66.3024 2.95829 66.3532C3.10066 66.404 3.25498 66.4099 3.40076 66.3701C3.54655 66.3304 3.6769 66.2468 3.77453 66.1306C3.87216 66.0144 3.93244 65.8709 3.94738 65.7193C4.12897 62.6046 7.45208 58.8487 13.1359 59.2701C17.149 59.5816 19.201 53.1507 15.8779 49.7613C11.7739 45.5656 5.67249 47.2146 2.60361 51.5934C-1.64561 57.6578 0.00686236 62.8245 2.60361 66.0857Z" fill="#330066"/>
  </svg>
)

const JoyLogo = ({ size = 28 }) => (
  <svg width={size * 1.59} height={size} viewBox="0 0 148 93" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M18.6032 71.2595C18.6881 71.0957 18.8298 70.9693 19.0012 70.9043C23.777 68.6141 27.8447 61.652 32.0576 43.6969C32.2661 42.7953 32.9924 39.5851 33.8962 35.5906C35.7475 27.4081 38.3434 15.9345 38.7583 14.2725C42.6262 -2.96803 55.9186 -0.439658 60.0952 1.11767C60.2092 1.16059 60.3111 1.23106 60.3918 1.3229C60.4726 1.41474 60.5298 1.52516 60.5585 1.64449C60.5872 1.76382 60.5864 1.88842 60.5563 2.00739C60.5262 2.12635 60.4676 2.23605 60.3857 2.32689C58.9875 3.92086 57.335 7.89663 55.0833 17.3689C53.8848 22.4073 49.5266 40.5272 47.9468 47.0863C43.3525 66.3423 28.7889 71.6555 19.3644 72.3517C19.183 72.3769 18.9987 72.3337 18.8468 72.2304C18.695 72.1271 18.5862 71.971 18.5412 71.7919C18.4963 71.6128 18.5184 71.4232 18.6032 71.2595Z" fill="white"/>
    <path d="M142.428 19.9888C148.221 21.8576 148.149 28.087 147.295 32.0994C145.796 38.3947 143.399 44.4368 140.177 50.0361C140.09 50.1923 139.951 50.3121 139.785 50.3741C139.619 50.4362 139.436 50.4362 139.27 50.3744C139.103 50.3126 138.964 50.1928 138.877 50.0368C138.791 49.8807 138.762 49.6986 138.797 49.5231C139.807 43.039 138.521 36.4029 135.165 30.7802C130.552 23.1585 138.306 18.6514 142.428 19.9888Z" fill="white"/>
    <path d="M102.751 25.6501C107.145 21.2896 121.945 12.9533 127.302 35.3789C129.423 43.8205 129.315 52.6756 126.989 61.0622C124.664 69.4488 120.201 77.0744 114.046 83.1797C113.926 83.2871 113.775 83.3537 113.616 83.3699C113.456 83.3862 113.296 83.3512 113.157 83.27C113.018 83.1889 112.908 83.0656 112.843 82.9178C112.778 82.77 112.76 82.6052 112.793 82.4468C117.078 66.1956 114.409 27.2991 103.205 26.9326C103.064 26.9194 102.929 26.8657 102.817 26.778C102.705 26.6902 102.62 26.5721 102.573 26.4373C102.525 26.3026 102.517 26.157 102.548 26.0175C102.58 25.8781 102.65 25.7506 102.751 25.6501Z" fill="white"/>
    <path d="M106.165 88.0715C106.336 88.035 106.515 88.0608 106.67 88.1442C106.824 88.2276 106.944 88.3634 107.01 88.5276C107.075 88.6917 107.08 88.8738 107.025 89.0417C106.97 89.2097 106.859 89.3527 106.71 89.4456C103.381 91.9224 99.3102 93.1707 95.1785 92.9817C84.2831 92.487 83.8291 83.8209 87.0251 79.7535C88.7446 77.7368 91.0516 76.3196 93.6168 75.7045C93.7383 75.6907 93.8613 75.7073 93.975 75.7529C94.0886 75.7985 94.1893 75.8716 94.2683 75.9657C94.3473 76.0599 94.402 76.1722 94.4278 76.2928C94.4535 76.4134 94.4494 76.5386 94.4159 76.6572C92.9813 81.4757 96.6676 89.7754 106.165 88.0715Z" fill="white"/>
    <path fillRule="evenodd" clipRule="evenodd" d="M61.3845 28.7281C67.3615 23.5257 74.9733 20.6303 82.8667 20.5567C95.1967 20.5567 104.04 28.5083 104.04 40.7104C103.886 45.2095 102.82 49.6292 100.909 53.6971C98.9978 57.765 96.2813 61.395 92.9268 64.3635C87.1036 69.534 79.6194 72.3982 71.8623 72.4249C59.1147 72.4249 50.362 64.3635 50.362 52.0514C50.5649 47.6186 51.6446 43.2716 53.5376 39.2661C55.4306 35.2606 58.0986 31.6777 61.3845 28.7281ZM74.2048 67.6797C80.9237 64.107 85.4635 46.7382 86.208 43.8617C87.1704 40.5272 90.0577 20.4651 80.4334 25.1921C73.9602 28.4489 69.549 44.7978 68.5208 48.6084L68.4121 49.0101C67.1954 53.8469 64.4897 72.7364 74.2048 67.6797Z" fill="white"/>
    <path d="M2.60361 66.0857C2.69221 66.2091 2.81591 66.3024 2.95829 66.3532C3.10066 66.404 3.25498 66.4099 3.40076 66.3701C3.54655 66.3304 3.6769 66.2468 3.77453 66.1306C3.87216 66.0144 3.93244 65.8709 3.94738 65.7193C4.12897 62.6046 7.45208 58.8487 13.1359 59.2701C17.149 59.5816 19.201 53.1507 15.8779 49.7613C11.7739 45.5656 5.67249 47.2146 2.60361 51.5934C-1.64561 57.6578 0.00686236 62.8245 2.60361 66.0857Z" fill="white"/>
  </svg>
)

const Pill = ({ children, color = C.inkLight, bg = C.borderLight, size = 11 }) => (
  <span style={{ display: 'inline-flex', alignItems: 'center', fontSize: size, padding: '3px 10px', borderRadius: 999, fontWeight: 600, background: bg, color, letterSpacing: '0.01em', whiteSpace: 'nowrap' }}>{children}</span>
)

const StatusPill = ({ status }) => {
  const map = {
    Paid: { bg: C.greenLight, color: C.green },
    Pending: { bg: C.amberLight, color: C.amber },
    Partial: { bg: C.blueLight, color: C.blue },
    waived: { bg: C.borderLight, color: C.inkLight },
  }
  const s = map[status] || map.waived
  return <Pill bg={s.bg} color={s.color}>{status}</Pill>
}

const CategoryPill = ({ cat }) => (
  <Pill bg={C.purpleLight} color={C.purpleMid}>{cat}</Pill>
)

const Btn = ({ children, onClick, variant = 'ghost', size = 'md', danger }) => {
  const sizes = { sm: { fontSize: 12, padding: '5px 12px', borderRadius: 8 }, md: { fontSize: 13, padding: '9px 20px', borderRadius: 10 } }
  const variants = {
    primary: { background: C.purple, color: '#fff', border: 'none' },
    ghost: { background: C.offWhite, color: C.inkMid, border: `1px solid ${C.border}` },
    text: { background: 'transparent', color: C.purple, border: 'none', padding: 0 },
  }
  const v = danger ? { background: C.redLight, color: C.red, border: 'none' } : variants[variant]
  return (
    <button style={{ ...sizes[size], ...v, fontFamily: 'inherit', fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}
      onClick={onClick}>{children}</button>
  )
}

const Field = ({ label, hint, children }) => (
  <div style={{ marginBottom: 16 }}>
    <label style={{ display: 'block', fontSize: 12, color: C.inkLight, marginBottom: 6, fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase' }}>{label}</label>
    {hint && <div style={{ fontSize: 11, color: C.inkFaint, marginBottom: 6 }}>{hint}</div>}
    {children}
  </div>
)

const Card = ({ children, onClick, noPad, style = {} }) => (
  <div onClick={onClick} style={{
    background: C.white, borderRadius: 18, border: `1px solid ${C.border}`,
    padding: noPad ? 0 : '20px 24px', cursor: onClick ? 'pointer' : 'default',
    boxShadow: C.shadow, transition: 'box-shadow 0.2s, transform 0.2s', overflow: 'hidden', ...style
  }}
    onMouseEnter={e => { if (onClick) { e.currentTarget.style.boxShadow = C.shadowMd; e.currentTarget.style.transform = 'translateY(-1px)' } }}
    onMouseLeave={e => { e.currentTarget.style.boxShadow = C.shadow; e.currentTarget.style.transform = 'translateY(0)' }}>
    {children}
  </div>
)

const StatCard = ({ label, value, color, sub, onClick }) => (
  <div onClick={onClick} style={{
    background: C.white, borderRadius: 18, padding: '22px 24px', border: `1px solid ${C.border}`,
    boxShadow: C.shadow, cursor: onClick ? 'pointer' : 'default', transition: 'box-shadow 0.2s'
  }}
    onMouseEnter={e => { if (onClick) e.currentTarget.style.boxShadow = C.shadowMd }}
    onMouseLeave={e => { e.currentTarget.style.boxShadow = C.shadow }}>
    <div style={{ fontSize: 11, color: C.inkFaint, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10 }}>{label}</div>
    <div style={{ fontSize: 26, fontWeight: 800, color: color || C.ink, letterSpacing: '-0.03em', lineHeight: 1 }}>{value}</div>
    {sub && <div style={{ fontSize: 12, color: C.inkFaint, marginTop: 6 }}>{sub}</div>}
  </div>
)

const SectionTitle = ({ children, action }) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, marginTop: 8 }}>
    <h2 style={{ fontSize: 16, fontWeight: 800, color: C.ink, margin: 0, letterSpacing: '-0.02em' }}>{children}</h2>
    {action}
  </div>
)

const BackLink = ({ label, onClick }) => (
  <button onClick={onClick} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, color: C.inkLight, fontFamily: 'inherit', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 24, padding: 0, letterSpacing: '-0.01em' }}>
    <span style={{ fontSize: 16 }}>←</span> {label}
  </button>
)

const DataTable = ({ headers, rows, empty = 'Nothing here yet' }) => (
  <div style={{ background: C.white, borderRadius: 18, border: `1px solid ${C.border}`, overflow: 'hidden', boxShadow: C.shadow }}>
    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
      <thead>
        <tr style={{ background: C.offWhite }}>
          {headers.map((h, i) => (
            <th key={i} style={{ textAlign: 'left', padding: '11px 18px', color: C.inkFaint, fontWeight: 700, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.07em', borderBottom: `1px solid ${C.border}`, whiteSpace: 'nowrap' }}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.length > 0 ? rows : (
          <tr><td colSpan={headers.length} style={{ padding: '36px 18px', textAlign: 'center', color: C.inkFaint, fontSize: 13 }}>{empty}</td></tr>
        )}
      </tbody>
    </table>
  </div>
)

const TD = ({ children, bold, faint, color, right, nowrap }) => (
  <td style={{ padding: '13px 18px', borderBottom: `1px solid ${C.borderLight}`, fontWeight: bold ? 700 : 400, color: faint ? C.inkFaint : color || C.ink, fontSize: 13, textAlign: right ? 'right' : 'left', whiteSpace: nowrap ? 'nowrap' : 'normal' }}>{children}</td>
)

// ── Main App ──────────────────────────────────────────────────────────────────

export default function App() {
  const [page, setPage] = useState('dashboard')
  const [data, setData] = useState({ clients: [], events: [], expenses: [], invoices: [], sponsors: [], extraCommissions: [] })
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)
  const [clientDetail, setClientDetail] = useState(null)
  const [eventDetail, setEventDetail] = useState(null)
  const [form, setForm] = useState({})
  const [showPending, setShowPending] = useState(false)
  const [showPendingSponsors, setShowPendingSponsors] = useState(false)
  const [calYear, setCalYear] = useState(new Date().getFullYear())
  const [calMonth, setCalMonth] = useState(new Date().getMonth())
  const [selYear, setSelYear] = useState('all')
  const [pnlYear, setPnlYear] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    const [c, e, ex, i, s, ec] = await Promise.all([
      supabase.from('clients').select('*').order('name'),
      supabase.from('events').select('*').order('date', { ascending: false }),
      supabase.from('expenses').select('*').order('date', { ascending: false }),
      supabase.from('invoices').select('*').order('date', { ascending: false }),
      supabase.from('sponsors').select('*').order('date', { ascending: false }),
      supabase.from('extra_commissions').select('*').order('date', { ascending: false }),
    ])
    setData({ clients: c.data||[], events: e.data||[], expenses: ex.data||[], invoices: i.data||[], sponsors: s.data||[], extraCommissions: ec.data||[] })
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const gc = id => data.clients.find(c => c.id === id) || { service_rate: 10, gcio_style: false, name: '?' }
  const ge = id => data.events.find(e => e.id === id) || { commission_waived: false, name: '?' }
  const cName = id => gc(id).name
  const eName = id => ge(id).name
  const isGcio = id => !!gc(id).gcio_style
  const rate = id => gc(id).service_rate / 100

  const evtSpent = eid => data.expenses.filter(e => e.event_id === eid).reduce((a,e) => a+Number(e.amount), 0)
  const evtBilling = eid => {
    const invs = data.invoices.filter(i => i.event_id === eid && Number(i.amount) > 0)
    if (invs.length === 0) return evtSpent(eid) > 0 ? 'needs' : null
    return invs.some(i => i.status !== 'Paid') ? 'pending' : 'complete'
  }
  const billingPill = eid => {
    const s = evtBilling(eid)
    if (s === 'needs') return <Pill bg={C.redLight} color={C.red}>Needs invoice</Pill>
    if (s === 'pending') return <Pill bg={C.amberLight} color={C.amber}>Invoice pending</Pill>
    if (s === 'complete') return <Pill bg={C.greenLight} color={C.green}>Complete</Pill>
    return null
  }
  const evtGross = eid => { const ev = ge(eid); if (ev.commission_waived) return 0; if (ev.commission_override != null) return Number(ev.commission_override); if (ev.commission_rate != null) return evtSpent(eid) * (Number(ev.commission_rate) / 100); return evtSpent(eid) * rate(ev.client_id) }
  const commLabelFor = event => event.commission_waived ? 'waived' : event.commission_override != null ? 'fixed' : event.commission_rate != null ? `${event.commission_rate}%` : `${Math.round(rate(event.client_id)*100)}%`
  const evtJoy = eid => data.sponsors.filter(s => s.event_id === eid && s.joy_contribution).reduce((a,s) => a+Number(s.amount), 0)
  const evtExtra = eid => data.extraCommissions.filter(ec => ec.event_id === eid).reduce((a,ec) => a+Number(ec.amount), 0)
  const evtNet = eid => evtGross(eid) - evtJoy(eid) + evtExtra(eid)
  const evtAllSp = eid => data.sponsors.filter(s => s.event_id === eid).reduce((a,s) => a+Number(s.amount), 0)
  const evtGcioNet = eid => evtGross(eid) - evtJoy(eid)
  const evtSurplus = eid => { const ev = ge(eid); if (!isGcio(ev.client_id)) return null; return evtAllSp(eid) - evtSpent(eid) - evtGcioNet(eid) }
  const cliSpent = cid => data.expenses.filter(e => e.client_id === cid).reduce((a,e) => a+Number(e.amount), 0)
  const cliNet = cid => data.events.filter(e => e.client_id === cid).reduce((a,ev) => a+evtNet(ev.id), 0)
  const cliSurplus = cid => { if (!isGcio(cid)) return null; return data.events.filter(e => e.client_id === cid).reduce((a,ev) => a+(evtSurplus(ev.id)||0), 0) }
  const cliExtSp = cid => data.sponsors.filter(s => s.client_id === cid && !s.joy_contribution).reduce((a,s) => a+Number(s.amount), 0)

  const openModal = (type, defaults = {}) => { setModal(type); setForm({ date: today(), status: 'Pending', category: 'Misc', service_rate: 10, ...defaults }) }
  const closeModal = () => { setModal(null); setForm({}) }
  const sf = (k,v) => setForm(f => ({ ...f, [k]: v }))

  const del = async (table, id) => {
    if (!confirm('Delete this record?')) return
    await supabase.from(table).delete().eq('id', id)
    await load()
  }

  const save = async () => {
    if (modal === 'addClient') {
      await supabase.from('clients').insert({ name: form.name, contact: form.contact||'', email: form.email||'', service_rate: Number(form.service_rate)||10, gcio_style: !!form.gcio_style, agreement_url: form.agreement_url||null })
    } else if (modal === 'editClient') {
      await supabase.from('clients').update({ name: form.name, contact: form.contact||'', email: form.email||'', service_rate: Number(form.service_rate)||10, gcio_style: !!form.gcio_style, agreement_url: form.agreement_url||null }).eq('id', form.id)
    } else if (modal === 'addEvent') {
      const end_date = form.end_date && form.end_date >= form.date ? form.end_date : form.date
      await supabase.from('events').insert({ client_id: form.client_id, name: form.name, date: form.date, end_date, city: form.city||'', location: form.location||'', commission_waived: !!form.commission_waived, commission_rate: form.commission_rate!=null&&form.commission_rate!=='' ? Number(form.commission_rate) : null, commission_override: form.commission_override!=null&&form.commission_override!=='' ? Number(form.commission_override) : null })
    } else if (modal === 'editEvent') {
      const end_date = form.end_date && form.end_date >= form.date ? form.end_date : form.date
      await supabase.from('events').update({ name: form.name, date: form.date, end_date, city: form.city||'', location: form.location||'', commission_waived: !!form.commission_waived, commission_rate: form.commission_rate!=null&&form.commission_rate!=='' ? Number(form.commission_rate) : null, commission_override: form.commission_override!=null&&form.commission_override!=='' ? Number(form.commission_override) : null }).eq('id', form.id)
    } else if (modal === 'addExpense' || modal === 'editExpense') {
      const d = { description: form.description||'', amount: Number(form.amount)||0, date: form.date, category: form.category, vendor: form.vendor||'', receipt_url: form.receipt_url||null }
      if (form.id) { await supabase.from('expenses').update(d).eq('id', form.id) }
      else { await supabase.from('expenses').insert({ ...d, client_id: form.client_id, event_id: form.event_id }) }
    } else if (modal === 'addInvoice' || modal === 'editInvoice') {
      const d = { amount: Number(form.amount)||0, date: form.date, status: form.status, notes: form.notes||'', invoice_number: form.invoice_number||null, invoice_url: form.invoice_url||null }
      if (form.id) { await supabase.from('invoices').update(d).eq('id', form.id) }
      else { await supabase.from('invoices').insert({ ...d, client_id: form.client_id, event_id: form.event_id }) }
    } else if (modal === 'addSponsor' || modal === 'editSponsor') {
      const d = { sponsor_name: form.sponsor_name||'', amount: Number(form.amount)||0, date: form.date, status: form.status, joy_contribution: !!form.joy_contribution, notes: form.notes||'', invoice_number: form.invoice_number||null, payment_url: form.payment_url||null }
      if (form.id) { await supabase.from('sponsors').update(d).eq('id', form.id) }
      else { await supabase.from('sponsors').insert({ ...d, client_id: form.client_id, event_id: form.event_id }) }
    } else if (modal === 'addExtraCommission' || modal === 'editExtraCommission') {
      const d = { description: form.description||'', amount: Number(form.amount)||0, date: form.date, notes: form.notes||'' }
      if (form.id) { await supabase.from('extra_commissions').update(d).eq('id', form.id) }
      else { await supabase.from('extra_commissions').insert({ ...d, client_id: form.client_id, event_id: form.event_id }) }
    }
    closeModal(); await load()
  }

  const clientEvents = form.client_id ? data.events.filter(e => e.client_id === form.client_id) : []
  const navTo = p => { setPage(p); setClientDetail(null); setEventDetail(null) }

  const wrap = { padding: '28px 32px', maxWidth: 1200, margin: '0 auto' }
  const grid4 = { display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, marginBottom: 28 }

  const exportEventPDF = (event) => {
    const client = gc(event.client_id)
    const exps = data.expenses.filter(e => e.event_id === event.id)
    const invs = data.invoices.filter(i => i.event_id === event.id)
    const spons = data.sponsors.filter(s => s.event_id === event.id)
    const spent = evtSpent(event.id), gross = evtGross(event.id), jc = evtJoy(event.id)
    const extra = data.extraCommissions.filter(ec => ec.event_id === event.id)
    const gcio = client.gcio_style, allSp = evtAllSp(event.id), surplus = evtSurplus(event.id)
    const f = fmt, th = pdfTh, td = pdfTd, tbl = pdfTbl, stat = pdfStat, link = pdfLink
    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${event.name}</title>
    <style>*{box-sizing:border-box;margin:0;padding:0;}body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#111118;background:white;padding:40px;max-width:960px;margin:0 auto;}@media print{.no-print{display:none;}}</style>
    </head><body>
    <div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:32px;padding-bottom:20px;border-bottom:3px solid #330066;">
      <div>
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:#330066;font-weight:700;margin-bottom:8px;">Joy Life — Event Summary</div>
        <h1 style="font-size:26px;font-weight:900;letter-spacing:-0.03em;margin-bottom:8px;">${event.name}</h1>
        <div style="font-size:14px;color:#666;">${evtDateLabel(event)} &nbsp;·&nbsp; ${event.city} &nbsp;·&nbsp; ${event.location||''}</div>
        <div style="font-size:13px;color:#888;margin-top:4px;">Client: <strong>${client.name}</strong> &nbsp;·&nbsp; ${commLabelFor(event)} commission</div>
      </div>
      <button class="no-print" onclick="window.print()" style="font-size:13px;padding:10px 20px;background:#330066;color:white;border:none;border-radius:10px;cursor:pointer;font-weight:700;">Print / Save PDF</button>
    </div>
    <div style="display:grid;grid-template-columns:repeat(${jc>0?4:3},1fr);gap:12px;margin-bottom:28px;">
      ${stat('Spent (fronted)',f(spent),'#DC2626')}
      ${jc>0?stat('Joy contribution','-'+f(jc),'#DC2626'):''}
      ${stat(`Joy gross commission (${commLabelFor(event)})`,f(gross),'#330066')}
      ${gcio?stat('All sponsor income',f(allSp),'#1D4ED8'):''}
      ${gcio?stat('Surplus to '+client.name,f(surplus||0),(surplus||0)>=0?'#059669':'#DC2626'):''}
    </div>
    ${extra.length>0?`<h3 style="font-size:14px;font-weight:700;margin:0 0 10px;">Additional commission</h3>${tbl(['Description','Amount','Notes'],extra.map(e=>`<tr>${td([e.description,f(e.amount),e.notes||''])}</tr>`).join(''))}` :''}
    <h3 style="font-size:14px;font-weight:700;margin:0 0 10px;">Expenses</h3>
    ${tbl(['Date','Category','Vendor','Description','Amount','Receipt'],exps.map(e=>`<tr>${td([e.date,e.category,e.vendor,e.description,f(e.amount),link(e.receipt_url)])}</tr>`).join(''),`<tr><td colspan="4" style="padding:9px 12px;">Subtotal (fronted)</td><td style="padding:9px 12px;">${f(spent)}</td><td></td></tr><tr><td colspan="4" style="padding:9px 12px;">Commission (${commLabelFor(event)})</td><td style="padding:9px 12px;">${f(gross)}</td><td></td></tr><tr><td colspan="4" style="padding:9px 12px;font-weight:700;border-top:1.5px solid #e8e6e0;">Total</td><td style="padding:9px 12px;font-weight:700;border-top:1.5px solid #e8e6e0;">${f(spent+gross)}</td><td style="border-top:1.5px solid #e8e6e0;"></td></tr>`)}
    <h3 style="font-size:14px;font-weight:700;margin:0 0 10px;">Invoices sent</h3>
    ${tbl(['Date','Amount','Status','Notes','Invoice #'],invs.map(i=>`<tr>${td([i.date,f(i.amount),i.status,i.notes||'',i.invoice_number||'—'])}</tr>`).join(''))}
    ${spons.length>0?`<h3 style="font-size:14px;font-weight:700;margin:0 0 10px;">Sponsor payments</h3>${tbl(['Date','Sponsor','Amount','Status','Type','Notes','Invoice #'],spons.map(s=>`<tr>${td([s.date,s.sponsor_name,f(s.amount),s.status,s.joy_contribution?'Joy contribution':'External',s.notes||'',s.invoice_number||'—'])}</tr>`).join(''))}` :''}
    <div style="margin-top:32px;padding-top:16px;border-top:1px solid #e8e6e0;font-size:11px;color:#aaa;text-align:center;">Generated by Joy Life Event Tracker · ${new Date().toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})}</div>
    </body></html>`
    openPdfWindow(html)
  }

  const exportClientPDF = (client) => {
    const events = data.events.filter(e => e.client_id === client.id).sort((a,b) => a.date?.localeCompare(b.date))
    const spent = cliSpent(client.id), gross = events.reduce((a,ev) => a+evtGross(ev.id), 0)
    const gcio = client.gcio_style
    const f = fmt, td = pdfTd, tbl = pdfTbl, stat = pdfStat, link = pdfLink
    const subhead = label => `<div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#aaa;margin:0 0 8px;">${label}</div>`
    const eventSection = ev => {
      const evExps = data.expenses.filter(e => e.event_id === ev.id)
      const evInvs = data.invoices.filter(i => i.event_id === ev.id)
      const evSpons = data.sponsors.filter(s => s.event_id === ev.id)
      const evSpent = evtSpent(ev.id), evGross = evtGross(ev.id), evSurplus = evtSurplus(ev.id)
      return `
      <div style="margin-bottom:32px;padding-top:24px;border-top:2px solid #e8e6e0;">
        <div style="display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin-bottom:2px;">
          <h2 style="font-size:17px;font-weight:800;">${ev.name}</h2>
          <div style="font-size:12px;color:#aaa;white-space:nowrap;">${ev.date}</div>
        </div>
        <div style="font-size:13px;color:#888;margin-bottom:16px;">${ev.city}${ev.location?' · '+ev.location:''}</div>
        <div style="display:grid;grid-template-columns:repeat(${gcio?3:2},1fr);gap:12px;margin-bottom:20px;">
          ${stat('Spent (fronted)',f(evSpent),'#DC2626')}
          ${stat(`Gross commission (${commLabelFor(ev)})`,f(evGross),'#330066')}
          ${gcio?stat('Surplus',f(evSurplus||0),(evSurplus||0)>=0?'#059669':'#DC2626'):''}
        </div>
        ${evExps.length>0?`${subhead('Expenses')}${tbl(['Date','Category','Vendor','Description','Amount','Receipt'],evExps.map(e=>`<tr>${td([e.date,e.category,e.vendor,e.description,f(e.amount),link(e.receipt_url)])}</tr>`).join(''),`<tr><td colspan="4" style="padding:9px 12px;">Subtotal (fronted)</td><td style="padding:9px 12px;">${f(evSpent)}</td><td></td></tr><tr><td colspan="4" style="padding:9px 12px;">Commission (${commLabelFor(ev)})</td><td style="padding:9px 12px;">${f(evGross)}</td><td></td></tr><tr><td colspan="4" style="padding:9px 12px;font-weight:700;border-top:1.5px solid #e8e6e0;">Total</td><td style="padding:9px 12px;font-weight:700;border-top:1.5px solid #e8e6e0;">${f(evSpent+evGross)}</td><td style="border-top:1.5px solid #e8e6e0;"></td></tr>`)}`:''}
        ${evInvs.length>0?`${subhead('Invoices')}${tbl(['Date','Amount','Status','Notes','Invoice #'],evInvs.map(i=>`<tr>${td([i.date,f(i.amount),i.status,i.notes||'',i.invoice_number||'—'])}</tr>`).join(''))}`:''}
        ${evSpons.length>0?`${subhead('Sponsor payments')}${tbl(['Date','Sponsor','Amount','Status','Type','Notes','Invoice #'],evSpons.map(s=>`<tr>${td([s.date,s.sponsor_name,f(s.amount),s.status,s.joy_contribution?'Joy contribution':'External',s.notes||'',s.invoice_number||'—'])}</tr>`).join(''))}`:''}
      </div>`
    }
    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${client.name}</title>
    <style>*{box-sizing:border-box;margin:0;padding:0;}body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#111118;background:white;padding:40px;max-width:960px;margin:0 auto;}@media print{.no-print{display:none;}}</style>
    </head><body>
    <div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:32px;padding-bottom:20px;border-bottom:3px solid #330066;">
      <div>
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:#330066;font-weight:700;margin-bottom:8px;">Joy Life — Client Summary</div>
        <h1 style="font-size:26px;font-weight:900;letter-spacing:-0.03em;margin-bottom:8px;">${client.name}</h1>
        <div style="font-size:13px;color:#888;">${client.service_rate}% commission${client.contact?' &nbsp;·&nbsp; '+client.contact:''}</div>
      </div>
      <button class="no-print" onclick="window.print()" style="font-size:13px;padding:10px 20px;background:#330066;color:white;border:none;border-radius:10px;cursor:pointer;font-weight:700;">Print / Save PDF</button>
    </div>
    <div style="display:grid;grid-template-columns:1fr;gap:12px;margin-bottom:8px;">
      ${stat('Total (spent + commission)',f(spent+gross),'#330066')}
    </div>
    ${events.map(eventSection).join('')}
    <div style="margin-top:8px;padding-top:16px;border-top:1px solid #e8e6e0;font-size:11px;color:#aaa;text-align:center;">Generated by Joy Life Event Tracker · ${new Date().toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})}</div>
    </body></html>`
    openPdfWindow(html)
  }

  const exportClientPnlPDF = (client, year) => {
    const inYear = ev => year === 'all' || ev.date?.startsWith(year)
    const events = data.events.filter(e => e.client_id === client.id && inYear(e)).sort((a,b) => (a.date||'').localeCompare(b.date||''))
    const ids = new Set(events.map(e => e.id))
    const exps = data.expenses.filter(e => ids.has(e.event_id))
    const spons = data.sponsors.filter(s => ids.has(s.event_id))
    const sum = (arr, fn = x => Number(x.amount)) => arr.reduce((a,x) => a + (Number(fn(x))||0), 0)
    const f = fmt, td = pdfTd, tbl = pdfTbl, link = pdfLink
    const color = n => n >= 0 ? '#059669' : '#DC2626'
    // Extra commissions are deliberately left out: Joy commission here is the event fee less Joy's own contribution.
    const row = ev => {
      const revenue = evtAllSp(ev.id), costs = evtSpent(ev.id), gross = evtGross(ev.id), credit = evtJoy(ev.id), net = gross - credit
      return { ev, revenue, costs, gross, credit, net, result: revenue - costs - net }
    }
    const rows = events.map(row)
    const T = k => sum(rows, r => r[k])
    // Surplus (or deficit) left over from this client's events in earlier years, carried into this period.
    const priorEvents = year === 'all' ? [] : data.events.filter(e => e.client_id === client.id && e.date && e.date.slice(0,4) < year)
    const priorYears = [...new Set(priorEvents.map(e => e.date.slice(0,4)))].sort()
    const priorLabel = priorYears.length === 1 ? priorYears[0] : `${priorYears[0]}–${priorYears[priorYears.length-1]}`
    const carried = sum(priorEvents.map(row), r => r.result)
    const hasCarry = priorEvents.length > 0
    const closing = carried + T('result')
    const revPaid = sum(spons.filter(s => !s.joy_contribution && s.status === 'Paid'))
    const revPending = sum(spons.filter(s => !s.joy_contribution && s.status !== 'Paid'))
    const revJoy = sum(spons.filter(s => s.joy_contribution))
    const cats = {}
    exps.forEach(e => { const c = e.category || 'Misc'; cats[c] = (cats[c]||0) + Number(e.amount) })
    const catRows = Object.entries(cats).sort((a,b) => b[1]-a[1])
    const pending = spons.filter(s => !s.joy_contribution && s.status !== 'Paid').sort((a,b) => Number(b.amount)-Number(a.amount))
    const money = n => (n < 0 ? '−' : '') + f(Math.abs(n))
    const niceDate = d => d ? new Date(d + 'T00:00:00').toLocaleDateString('en-US', year === 'all' ? { month:'short', day:'numeric', year:'numeric' } : { month:'short', day:'numeric' }) : ''
    const niceRange = ev => ev.end_date && ev.end_date !== ev.date ? `${niceDate(ev.date)} – ${niceDate(ev.end_date)}` : niceDate(ev.date)
    const section = (title, blurb, body) => `<div class="section"><h2>${title}</h2>${blurb ? `<p class="blurb">${blurb}</p>` : ''}${body}</div>`
    const yearLabel = year === 'all' ? 'all years' : year
    const moneyOut = T('costs') + T('net')

    // 1. Where the money stands: a top-to-bottom walk from the opening balance to the closing balance.
    const step = (sign, label, amount, note, cls = '') => `<div class="step ${cls}"><div class="sign">${sign}</div><div class="label">${label}${note ? `<div class="note">${note}</div>` : ''}</div><div class="amt">${amount}</div></div>`
    const endLabel = hasCarry ? `Balance at end of ${year}` : (year === 'all' ? 'Net result' : `Net result for ${year}`)
    const endValue = hasCarry ? closing : T('result')
    const overview = `<div class="bridge">
      ${hasCarry ? step('', `Balance carried in from ${priorLabel}`, money(carried)) : ''}
      ${step('+', `Sponsor money for ${yearLabel} events`, f(T('revenue')), revPending > 0 ? `Includes ${f(revPending)} not received yet` : '')}
      ${step('−', 'Event costs', f(T('costs')), 'Venues, AV, travel, food and other vendors')}
      ${step('−', "Joy's fee", f(T('net')), T('credit') > 0 ? `${f(T('gross'))} commission, less Joy's own ${f(T('credit'))} contribution` : '')}
      ${step('=', endLabel, money(endValue), '', 'total ' + (endValue >= 0 ? 'pos' : 'neg'))}
    </div>
    ${hasCarry ? `<p class="blurb" style="margin-top:14px;">The ${year} events on their own ${T('result') >= 0 ? 'made' : 'lost'} <strong>${f(Math.abs(T('result')))}</strong>. The ${priorLabel} balance ${endValue >= 0 ? 'covers that, leaving' : 'leaves'} <strong>${money(closing)}</strong>.</p>` : ''}`

    // 2. Money in
    const simple = (rows, totalLabel, total) => `<table class="simple"><tbody>${rows.map(([l, v]) => `<tr><td>${l}</td><td class="num">${f(v)}</td></tr>`).join('')}<tr class="tot"><td>${totalLabel}</td><td class="num">${f(total)}</td></tr></tbody></table>`
    const moneyIn = simple([
      ['Received from sponsors', revPaid],
      ...(revPending > 0 ? [['Still owed by sponsors', revPending]] : []),
      ...(revJoy > 0 ? [["Joy's own sponsorship", revJoy]] : []),
    ], 'Total sponsor money', T('revenue'))
    const owed = pending.length === 0 ? '' : `<h3>Still owed</h3>${tbl(['Sponsor','Event','Amount','Invoice #'],
      pending.map(s => `<tr>${td([s.sponsor_name, eName(s.event_id), f(s.amount), s.invoice_number||'—'])}</tr>`).join(''),
      `<tr>${td(['<strong>Total</strong>','',`<strong>${f(revPending)}</strong>`,''])}</tr>`)}`

    // 3. Money out
    const moneyOutTbl = `<table class="simple"><tbody>
      ${catRows.map(([c, v]) => `<tr><td>${c}</td><td class="num">${f(v)}</td></tr>`).join('')}
      <tr class="sub"><td>Event costs</td><td class="num">${f(T('costs'))}</td></tr>
      <tr><td>Joy commission</td><td class="num">${f(T('gross'))}</td></tr>
      ${T('credit') > 0 ? `<tr><td>Less Joy's own contribution</td><td class="num">−${f(T('credit'))}</td></tr>` : ''}
      <tr class="sub"><td>Joy's fee</td><td class="num">${f(T('net'))}</td></tr>
      <tr class="tot"><td>Total money out</td><td class="num">${f(moneyOut)}</td></tr>
    </tbody></table>`

    // 4. Event by event
    const res = n => `<span style="color:${color(n)};font-weight:700;">${money(n)}</span>`
    const byEvent = tbl(['Event','Date','Sponsor money','Event costs',"Joy's fee",'Result'],
      rows.map(r => `<tr>${td([r.ev.name, niceRange(r.ev), f(r.revenue), f(r.costs), f(r.net), res(r.result)])}</tr>`).join(''),
      `<tr>${td(['<strong>Total</strong>','',`<strong>${f(T('revenue'))}</strong>`,`<strong>${f(T('costs'))}</strong>`,`<strong>${f(T('net'))}</strong>`,res(T('result'))])}</tr>`)

    // 5. Event detail
    const eventSection = r => {
      const ev = r.ev
      const evExps = data.expenses.filter(e => e.event_id === ev.id).sort((a,b) => (a.date||'').localeCompare(b.date||''))
      const evSpons = data.sponsors.filter(s => s.event_id === ev.id).sort((a,b) => (a.date||'').localeCompare(b.date||''))
      const feeNote = `${commLabelFor(ev) === 'fixed' ? 'fixed fee' : commLabelFor(ev) + ' commission'}${r.credit > 0 ? `, less ${f(r.credit)} Joy contribution` : ''}`
      return `<div class="event">
        <div class="ev-head"><h3 class="ev-name">${ev.name}</h3><div class="ev-date">${niceRange(ev)}</div></div>
        ${[ev.city, ev.location].filter(Boolean).length ? `<div class="ev-place">${[ev.city, ev.location].filter(Boolean).join(' · ')}</div>` : ''}
        <table class="simple ev-sum"><tbody>
          <tr><td>Sponsor money</td><td class="num">${f(r.revenue)}</td></tr>
          <tr><td>Event costs</td><td class="num">−${f(r.costs)}</td></tr>
          <tr><td>Joy's fee <span class="muted">(${feeNote})</span></td><td class="num">−${f(r.net)}</td></tr>
          <tr class="tot"><td>Result</td><td class="num">${res(r.result)}</td></tr>
        </tbody></table>
        ${evSpons.length>0?`<h4>Sponsors</h4>${tbl(['Sponsor','Amount','Status','Invoice #','Notes'],evSpons.map(s=>`<tr>${td([s.sponsor_name + (s.joy_contribution ? ' <span class="muted">(Joy contribution)</span>' : ''),f(s.amount),s.status,s.invoice_number||'—',s.notes||''])}</tr>`).join(''))}`:''}
        ${evExps.length>0?`<h4>Costs</h4>${tbl(['Date','Category','Vendor','Description','Amount','Receipt'],evExps.map(e=>`<tr>${td([niceDate(e.date),e.category||'',e.vendor||'',e.description||'',f(e.amount),link(e.receipt_url)])}</tr>`).join(''),`<tr>${td(['<strong>Total</strong>','','','',`<strong>${f(r.costs)}</strong>`,''])}</tr>`)}`:''}
      </div>`
    }

    const period = year === 'all' ? 'All years' : `January – December ${year}`
    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${client.name} P&amp;L ${year === 'all' ? '' : year}</title>
    <style>
      *{box-sizing:border-box;margin:0;padding:0;}
      body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#111118;background:white;padding:48px 40px;max-width:880px;margin:0 auto;line-height:1.45;}
      h2{font-size:20px;font-weight:800;letter-spacing:-0.02em;margin:0 0 6px;}
      h3{font-size:15px;font-weight:700;margin:24px 0 10px;}
      h4{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#999;margin:20px 0 8px;}
      .blurb{font-size:14px;color:#555;margin:0 0 18px;}
      .muted{color:#999;font-weight:400;}
      .section{margin:0 0 48px;}
      .bridge{border:1px solid #e8e6e0;border-radius:14px;overflow:hidden;}
      .step{display:flex;align-items:center;gap:16px;padding:16px 22px;border-bottom:1px solid #f0ede8;}
      .step:last-child{border-bottom:none;}
      .sign{width:18px;font-size:20px;font-weight:700;color:#999;text-align:center;}
      .label{flex:1;font-size:15px;}
      .note{font-size:12px;color:#999;margin-top:2px;}
      .amt{font-size:17px;font-weight:600;font-variant-numeric:tabular-nums;}
      .step.total{background:#f6f3fb;}
      .step.total .label{font-weight:800;font-size:16px;}
      .step.total .amt{font-size:24px;font-weight:900;}
      .step.pos .amt{color:#059669;} .step.neg .amt{color:#DC2626;}
      table.simple{width:100%;border-collapse:collapse;margin-bottom:8px;}
      table.simple td{padding:10px 4px;border-bottom:1px solid #f0ede8;font-size:14px;}
      table.simple td.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap;}
      table.simple tr.sub td{font-weight:700;border-bottom:1.5px solid #e8e6e0;}
      table.simple tr.tot td{font-weight:800;font-size:15px;border-top:2px solid #111118;border-bottom:none;padding-top:12px;}
      td{font-variant-numeric:tabular-nums;}
      .event{padding:28px 0 8px;border-top:2px solid #e8e6e0;}
      .ev-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;}
      .ev-name{font-size:17px;font-weight:800;margin:0;}
      .ev-date{font-size:13px;color:#888;white-space:nowrap;}
      .ev-place{font-size:13px;color:#888;margin:2px 0 0;}
      .ev-sum{max-width:520px;margin-top:14px;}
      .page-break{page-break-before:always;}
      @media print{.no-print{display:none;} body{padding:0;} .event{page-break-inside:avoid;}}
    </style>
    </head><body>
    <div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:40px;padding-bottom:20px;border-bottom:3px solid #330066;">
      <div>
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:#330066;font-weight:700;margin-bottom:8px;">Joy Life — Profit &amp; Loss</div>
        <h1 style="font-size:28px;font-weight:900;letter-spacing:-0.03em;margin-bottom:6px;">${client.name}</h1>
        <div style="font-size:14px;color:#666;">${period} &nbsp;·&nbsp; ${events.length} event${events.length!==1?'s':''}</div>
      </div>
      <button class="no-print" onclick="window.print()" style="font-size:13px;padding:10px 20px;background:#330066;color:white;border:none;border-radius:10px;cursor:pointer;font-weight:700;">Print / Save PDF</button>
    </div>
    ${section('Where the money stands', '', overview)}
    ${section('Money in', `All sponsor money for ${yearLabel} events.`, moneyIn + owed)}
    ${section('Money out', 'What the events cost, and Joy\u2019s fee for running them.', moneyOutTbl)}
    ${section('Event by event', 'Each event\u2019s sponsor money, less its costs and Joy\u2019s fee.', byEvent)}
    <div class="page-break">${section('Event details', 'Every sponsor and every cost, with receipts.', rows.map(eventSection).join(''))}</div>
    <div style="margin-top:8px;padding-top:16px;border-top:1px solid #e8e6e0;font-size:11px;color:#aaa;text-align:center;">Generated by Joy Life Event Tracker · ${new Date().toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})}</div>
    </body></html>`
    openPdfWindow(html)
  }

  // ── Internal finance report (Joy's own books): every client, every event, nothing excluded ──
  const financeData = year => {
    const events = data.events.filter(e => year === 'all' || e.date?.startsWith(year)).sort((a,b) => (a.date||'').localeCompare(b.date||''))
    const ids = new Set(events.map(e => e.id))
    const of = list => list.filter(x => ids.has(x.event_id))
    const rows = events.map(ev => {
      const spent = evtSpent(ev.id), gross = evtGross(ev.id), extra = evtExtra(ev.id), contrib = evtJoy(ev.id)
      const invs = data.invoices.filter(i => i.event_id === ev.id)
      const spons = data.sponsors.filter(s => s.event_id === ev.id && !s.joy_contribution)
      const amt = (l, f = () => true) => l.filter(f).reduce((a,x) => a+Number(x.amount), 0)
      return { ev, client: gc(ev.client_id), spent, gross, extra, contrib, net: gross + extra - contrib,
        invoiced: amt(invs), invPaid: amt(invs, i => i.status === 'Paid'), invPending: amt(invs, i => i.status !== 'Paid'),
        spRecv: amt(spons, s => s.status === 'Paid'), spPending: amt(spons, s => s.status !== 'Paid'),
        surplus: evtSurplus(ev.id), billing: evtBilling(ev.id) }
    })
    return { events, rows, expenses: of(data.expenses), invoices: of(data.invoices), sponsors: of(data.sponsors), extras: of(data.extraCommissions) }
  }

  const exportFinanceReport = year => {
    const { events, rows, invoices, sponsors, extras } = financeData(year)
    const esc = v => String(v ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    const f = fmt, td = pdfTd, tbl = pdfTbl, link = pdfLink
    const S = (k, list = rows) => list.reduce((a,r) => a + (Number(r[k])||0), 0)
    const money = n => (n < 0 ? '−' : '') + f(Math.abs(n))
    const col = n => n >= 0 ? '#059669' : '#DC2626'
    const niceDate = d => d ? new Date(d + 'T00:00:00').toLocaleDateString('en-US', { month:'short', day:'numeric', year:'numeric' }) : ''
    const niceRange = ev => ev.end_date && ev.end_date !== ev.date ? `${niceDate(ev.date)} – ${niceDate(ev.end_date)}` : niceDate(ev.date)
    const section = (title, blurb, body) => `<div class="section"><h2>${title}</h2>${blurb ? `<p class="blurb">${blurb}</p>` : ''}${body}</div>`
    const simple = items => `<table class="simple"><tbody>${items.map(([l, v, cls]) => `<tr class="${cls||''}"><td>${l}</td><td class="num">${v}</td></tr>`).join('')}</tbody></table>`
    const step = (sign, label, amount, note, cls = '') => `<div class="step ${cls}"><div class="sign">${sign}</div><div class="label">${label}${note ? `<div class="note">${note}</div>` : ''}</div><div class="amt">${amount}</div></div>`
    const billingWord = b => b === 'needs' ? '<span style="color:#DC2626;font-weight:700;">Needs invoice</span>' : b === 'pending' ? '<span style="color:#B45309;font-weight:700;">Invoice pending</span>' : b === 'complete' ? '<span style="color:#059669;font-weight:700;">Complete</span>' : '—'
    const clientIds = [...new Set(rows.map(r => r.client.id))]
    const gcioRows = rows.filter(r => r.client.gcio_style)
    const needs = rows.filter(r => r.billing === 'needs')
    const pendInvs = invoices.filter(i => i.status !== 'Paid' && Number(i.amount) > 0).sort((a,b) => Number(b.amount)-Number(a.amount))
    const pendSps = sponsors.filter(s => !s.joy_contribution && s.status !== 'Paid').sort((a,b) => Number(b.amount)-Number(a.amount))
    const contribs = sponsors.filter(s => s.joy_contribution)

    const income = `<div class="bridge">
      ${step('', 'Event commissions', f(S('gross')), `${rows.filter(r => r.gross > 0).length} events at each event's rate or fixed fee`)}
      ${step('+', 'Extra commissions', f(S('extra')), `${extras.length} item${extras.length!==1?'s':''}: room blocks, ticket commissions and similar`)}
      ${step('−', "Joy's own contributions", f(S('contrib')), contribs.length ? `${contribs.length} sponsorship${contribs.length!==1?'s':''} paid by Joy, taken out of commission` : '')}
      ${step('=', "Joy's net income", money(S('net')), '', 'total ' + (S('net') >= 0 ? 'pos' : 'neg'))}
    </div>`

    const cash = simple([
      ['Event costs fronted', f(S('spent'))],
      ['Invoiced to clients', f(S('invoiced')), 'sub'],
      ['&nbsp;&nbsp;Paid', f(S('invPaid'))],
      ['&nbsp;&nbsp;Not paid yet', f(S('invPending'))],
      [`Not invoiced yet <span class="muted">(${needs.length} event${needs.length!==1?'s':''} with costs and no invoice)</span>`, f(S('spent', needs) + S('gross', needs)), 'sub'],
      ...(gcioRows.length ? [
        ['Sponsor money for sponsor-funded events', f(S('spRecv', gcioRows) + S('spPending', gcioRows)), 'sub'],
        ['&nbsp;&nbsp;Received', f(S('spRecv', gcioRows))],
        ['&nbsp;&nbsp;Not received yet', f(S('spPending', gcioRows))],
        [`Surplus owed to sponsor-funded clients <span class="muted">(sponsor money less costs and Joy's commission)</span>`, money(S('surplus', gcioRows)), 'sub'],
      ] : []),
    ])

    const byClient = tbl(['Client','Events','Costs','Commission','Extra','Contrib.','Joy net income','Invoiced','Not paid'],
      clientIds.map(cid => { const rs = rows.filter(r => r.client.id === cid); return { name: rs[0].client.name, rs, net: S('net', rs) } })
        .sort((a,b) => b.net - a.net)
        .map(c => `<tr>${td([esc(c.name), c.rs.length, f(S('spent', c.rs)), f(S('gross', c.rs)), f(S('extra', c.rs)), S('contrib', c.rs) ? '−'+f(S('contrib', c.rs)) : f(0), `<strong>${f(c.net)}</strong>`, f(S('invoiced', c.rs)), f(S('invPending', c.rs))])}</tr>`).join(''),
      `<tr>${td(['<strong>Total</strong>', `<strong>${rows.length}</strong>`, `<strong>${f(S('spent'))}</strong>`, `<strong>${f(S('gross'))}</strong>`, `<strong>${f(S('extra'))}</strong>`, `<strong>${S('contrib') ? '−'+f(S('contrib')) : f(0)}</strong>`, `<strong>${f(S('net'))}</strong>`, `<strong>${f(S('invoiced'))}</strong>`, `<strong>${f(S('invPending'))}</strong>`])}</tr>`)

    const byEvent = tbl(['Event','Client','Date','Rate','Costs','Commission','Extra','Contrib.','Joy net','Billing'],
      rows.map(r => `<tr>${td([esc(r.ev.name), esc(r.client.name), niceRange(r.ev), commLabelFor(r.ev), f(r.spent), f(r.gross), r.extra ? f(r.extra) : '—', r.contrib ? '−'+f(r.contrib) : '—', `<strong>${f(r.net)}</strong>`, billingWord(r.billing)])}</tr>`).join(''),
      `<tr>${td(['<strong>Total</strong>','','','', `<strong>${f(S('spent'))}</strong>`, `<strong>${f(S('gross'))}</strong>`, `<strong>${f(S('extra'))}</strong>`, `<strong>${S('contrib') ? '−'+f(S('contrib')) : '—'}</strong>`, `<strong>${f(S('net'))}</strong>`, ''])}</tr>`)

    const outstanding = [
      needs.length ? `<h3>Events not invoiced yet</h3>${tbl(['Event','Client','Date','Costs','Commission','To invoice'], needs.map(r => `<tr>${td([esc(r.ev.name), esc(r.client.name), niceRange(r.ev), f(r.spent), f(r.gross), `<strong>${f(r.spent + r.gross)}</strong>`])}</tr>`).join(''), `<tr>${td(['<strong>Total</strong>','','',f(S('spent', needs)),f(S('gross', needs)),`<strong>${f(S('spent', needs) + S('gross', needs))}</strong>`])}</tr>`)}` : '',
      pendInvs.length ? `<h3>Invoices not paid yet</h3>${tbl(['Client','Event','Date','Invoice #','Amount','Link'], pendInvs.map(i => `<tr>${td([esc(cName(i.client_id)), esc(eName(i.event_id)), niceDate(i.date), esc(i.invoice_number||'—'), f(i.amount), link(i.invoice_url)])}</tr>`).join(''), `<tr>${td(['<strong>Total</strong>','','','',`<strong>${f(pendInvs.reduce((a,i)=>a+Number(i.amount),0))}</strong>`,''])}</tr>`)}` : '',
      pendSps.length ? `<h3>Sponsor payments not received yet</h3>${tbl(['Sponsor','Client','Event','Invoice #','Amount'], pendSps.map(s => `<tr>${td([esc(s.sponsor_name), esc(cName(s.client_id)), esc(eName(s.event_id)), esc(s.invoice_number||'—'), f(s.amount)])}</tr>`).join(''), `<tr>${td(['<strong>Total</strong>','','','',`<strong>${f(pendSps.reduce((a,s)=>a+Number(s.amount),0))}</strong>`])}</tr>`)}` : '',
    ].join('') || '<p class="blurb">Nothing outstanding.</p>'

    const extrasTbl = (extras.length ? `<h3>Extra commissions</h3>${tbl(['Date','Client','Event','Description','Amount','Notes'], [...extras].sort((a,b)=>(a.date||'').localeCompare(b.date||'')).map(x => `<tr>${td([niceDate(x.date), esc(cName(x.client_id)), esc(eName(x.event_id)), esc(x.description), f(x.amount), esc(x.notes||'')])}</tr>`).join(''), `<tr>${td(['<strong>Total</strong>','','','',`<strong>${f(S('extra'))}</strong>`,''])}</tr>`)}` : '')
      + (contribs.length ? `<h3>Joy's own contributions</h3>${tbl(['Date','Client','Event','Paid to','Amount','Notes'], contribs.map(s => `<tr>${td([niceDate(s.date), esc(cName(s.client_id)), esc(eName(s.event_id)), esc(s.sponsor_name), f(s.amount), esc(s.notes||'')])}</tr>`).join(''), `<tr>${td(['<strong>Total</strong>','','','',`<strong>${f(S('contrib'))}</strong>`,''])}</tr>`)}` : '')

    const eventDetail = r => {
      const ev = r.ev
      const exps = data.expenses.filter(e => e.event_id === ev.id).sort((a,b) => (a.date||'').localeCompare(b.date||''))
      const invs = data.invoices.filter(i => i.event_id === ev.id)
      const spons = data.sponsors.filter(s => s.event_id === ev.id)
      const xs = data.extraCommissions.filter(x => x.event_id === ev.id)
      return `<div class="event">
        <div class="ev-head"><h3 class="ev-name">${esc(ev.name)}</h3><div class="ev-date">${niceRange(ev)}</div></div>
        <div class="ev-place">${[esc(r.client.name), esc(ev.city), esc(ev.location)].filter(Boolean).join(' · ')} · ${billingWord(r.billing)}</div>
        <table class="simple ev-sum"><tbody>
          <tr><td>Costs fronted</td><td class="num">${f(r.spent)}</td></tr>
          <tr><td>Commission <span class="muted">(${commLabelFor(ev)})</span></td><td class="num">${f(r.gross)}</td></tr>
          ${r.extra ? `<tr><td>Extra commissions</td><td class="num">+${f(r.extra)}</td></tr>` : ''}
          ${r.contrib ? `<tr><td>Joy's own contribution</td><td class="num">−${f(r.contrib)}</td></tr>` : ''}
          <tr class="tot"><td>Joy net income</td><td class="num">${f(r.net)}</td></tr>
          ${r.client.gcio_style ? `<tr><td>Surplus to ${esc(r.client.name)}</td><td class="num" style="color:${col(r.surplus||0)};">${money(r.surplus||0)}</td></tr>` : ''}
        </tbody></table>
        ${xs.length ? `<h4>Extra commissions</h4>${tbl(['Date','Description','Amount','Notes'], xs.map(x => `<tr>${td([niceDate(x.date), esc(x.description), f(x.amount), esc(x.notes||'')])}</tr>`).join(''))}` : ''}
        ${invs.length ? `<h4>Invoices</h4>${tbl(['Date','Invoice #','Amount','Status','Notes','Link'], invs.map(i => `<tr>${td([niceDate(i.date), esc(i.invoice_number||'—'), f(i.amount), esc(i.status), esc(i.notes||''), link(i.invoice_url)])}</tr>`).join(''))}` : ''}
        ${spons.length ? `<h4>Sponsors</h4>${tbl(['Date','Sponsor','Amount','Status','Type','Invoice #','Notes'], spons.map(s => `<tr>${td([niceDate(s.date), esc(s.sponsor_name), f(s.amount), esc(s.status), s.joy_contribution ? 'Joy contribution' : 'External', esc(s.invoice_number||'—'), esc(s.notes||'')])}</tr>`).join(''))}` : ''}
        ${exps.length ? `<h4>Costs</h4>${tbl(['Date','Category','Vendor','Description','Amount','Receipt'], exps.map(e => `<tr>${td([niceDate(e.date), esc(e.category||''), esc(e.vendor||''), esc(e.description||''), f(e.amount), link(e.receipt_url)])}</tr>`).join(''), `<tr>${td(['<strong>Total</strong>','','','',`<strong>${f(r.spent)}</strong>`,''])}</tr>`)}` : ''}
      </div>`
    }

    const period = year === 'all' ? 'All years' : `January – December ${year}`
    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Joy corporate events finance report ${year === 'all' ? '' : year}</title>
    <style>
      *{box-sizing:border-box;margin:0;padding:0;}
      body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#111118;background:white;padding:48px 40px;max-width:1100px;margin:0 auto;line-height:1.45;}
      h2{font-size:20px;font-weight:800;letter-spacing:-0.02em;margin:0 0 6px;}
      h3{font-size:15px;font-weight:700;margin:24px 0 10px;}
      h4{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#999;margin:20px 0 8px;}
      .blurb{font-size:14px;color:#555;margin:0 0 18px;}
      .muted{color:#999;font-weight:400;}
      .section{margin:0 0 48px;}
      .bridge{border:1px solid #e8e6e0;border-radius:14px;overflow:hidden;max-width:760px;}
      .step{display:flex;align-items:center;gap:16px;padding:16px 22px;border-bottom:1px solid #f0ede8;}
      .step:last-child{border-bottom:none;}
      .sign{width:18px;font-size:20px;font-weight:700;color:#999;text-align:center;}
      .label{flex:1;font-size:15px;}
      .note{font-size:12px;color:#999;margin-top:2px;}
      .amt{font-size:17px;font-weight:600;font-variant-numeric:tabular-nums;}
      .step.total{background:#f6f3fb;}
      .step.total .label{font-weight:800;font-size:16px;}
      .step.total .amt{font-size:24px;font-weight:900;}
      .step.pos .amt{color:#059669;} .step.neg .amt{color:#DC2626;}
      table.simple{width:100%;max-width:760px;border-collapse:collapse;margin-bottom:8px;}
      table.simple td{padding:10px 4px;border-bottom:1px solid #f0ede8;font-size:14px;}
      table.simple td.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap;}
      table.simple tr.sub td{font-weight:700;}
      table.simple tr.tot td{font-weight:800;font-size:15px;border-top:2px solid #111118;border-bottom:none;padding-top:12px;}
      td{font-variant-numeric:tabular-nums;}
      .event{padding:28px 0 8px;border-top:2px solid #e8e6e0;}
      .ev-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;}
      .ev-name{font-size:17px;font-weight:800;margin:0;}
      .ev-date{font-size:13px;color:#888;white-space:nowrap;}
      .ev-place{font-size:13px;color:#888;margin:2px 0 0;}
      .ev-sum{max-width:520px;margin-top:14px;}
      .page-break{page-break-before:always;}
      @media print{.no-print{display:none;} body{padding:0;} .event{page-break-inside:avoid;}}
    </style>
    </head><body>
    <div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:40px;padding-bottom:20px;border-bottom:3px solid #330066;">
      <div>
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:#330066;font-weight:700;margin-bottom:8px;">Joy Life — Internal finance report</div>
        <h1 style="font-size:28px;font-weight:900;letter-spacing:-0.03em;margin-bottom:6px;">Corporate events</h1>
        <div style="font-size:14px;color:#666;">${period} &nbsp;·&nbsp; ${events.length} event${events.length!==1?'s':''} &nbsp;·&nbsp; ${clientIds.length} client${clientIds.length!==1?'s':''}</div>
      </div>
      <button class="no-print" onclick="window.print()" style="font-size:13px;padding:10px 20px;background:#330066;color:white;border:none;border-radius:10px;cursor:pointer;font-weight:700;">Print / Save PDF</button>
    </div>
    ${section("Joy's income", 'Everything Joy earned from these events, including extra commissions.', income)}
    ${section('Money fronted and billed', 'Costs Joy paid on clients\u2019 behalf, what has been invoiced and collected, and sponsor money held for sponsor-funded clients.', cash)}
    ${section('By client', '', byClient)}
    ${section('Every event', '', byEvent)}
    ${section('Outstanding', 'Money still to invoice or collect.', outstanding)}
    ${extrasTbl ? section('Extra commissions and contributions', '', extrasTbl) : ''}
    <div class="page-break">${section('Event details', 'Every invoice, sponsor payment, extra commission and cost, with receipts.', rows.map(eventDetail).join(''))}</div>
    <div style="margin-top:8px;padding-top:16px;border-top:1px solid #e8e6e0;font-size:11px;color:#aaa;text-align:center;">Generated by Joy Life Event Tracker · ${new Date().toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})}</div>
    </body></html>`
    openPdfWindow(html)
  }

  // One flat ledger of every line item, for the finance team's spreadsheets.
  const exportFinanceCsv = year => {
    const { rows, expenses, invoices, sponsors, extras } = financeData(year)
    const evById = Object.fromEntries(rows.map(r => [r.ev.id, r]))
    const head = ['Type','Date','Client','Event','Event date','Category / status','Vendor / sponsor','Description','Amount','Invoice #','Link']
    const lines = []
    const add = (type, date, eid, cat, who, desc, amount, inv, url) => { const r = evById[eid]; lines.push([type, date||'', r?.client.name||cName(eid), r?.ev.name||eName(eid), r?.ev.date||'', cat||'', who||'', desc||'', Number(amount||0).toFixed(2), inv||'', url||'']) }
    rows.forEach(r => add('Commission', r.ev.date, r.ev.id, commLabelFor(r.ev), '', 'Joy commission on event costs', r.gross))
    extras.forEach(x => add('Extra commission', x.date, x.event_id, '', '', [x.description, x.notes].filter(Boolean).join(' — '), x.amount))
    sponsors.filter(s => s.joy_contribution).forEach(s => add('Joy contribution', s.date, s.event_id, s.status, s.sponsor_name, s.notes, -Number(s.amount), s.invoice_number, s.payment_url))
    sponsors.filter(s => !s.joy_contribution).forEach(s => add('Sponsor payment', s.date, s.event_id, s.status, s.sponsor_name, s.notes, s.amount, s.invoice_number, s.payment_url))
    invoices.forEach(i => add('Invoice', i.date, i.event_id, i.status, '', i.notes, i.amount, i.invoice_number, i.invoice_url))
    expenses.forEach(e => add('Expense', e.date, e.event_id, e.category, e.vendor, e.description, e.amount, '', e.receipt_url))
    lines.sort((a,b) => (a[4]||'').localeCompare(b[4]||'') || a[3].localeCompare(b[3]) || a[0].localeCompare(b[0]) || (a[1]||'').localeCompare(b[1]||''))
    const cell = v => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s) && isNaN(Number(s))) s = "'" + s; return /[",\n\r]/.test(s) ? `"${s.replace(/"/g,'""')}"` : s }
    const csv = '\ufeff' + [head, ...lines].map(l => l.map(cell).join(',')).join('\r\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    a.download = `joy-corporate-events-ledger-${year === 'all' ? 'all-years' : year}.csv`
    document.body.appendChild(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  // ── Dashboard ───────────────────────────────────────────────────────────────
  const renderDashboard = () => {
    const years = [...new Set(data.events.map(e => e.date?.slice(0,4)).filter(Boolean))].sort((a,b) => b-a)

    const filterByYear = (items, dateKey) => selYear === 'all' ? items : items.filter(item => {
      const evId = item.event_id || item.id
      const ev = selYear === 'all' ? null : data.events.find(e => e.id === evId)
      if (dateKey === 'event') return item.date?.startsWith(selYear)
      return ev ? ev.date?.startsWith(selYear) : item.date?.startsWith(selYear)
    })

    const filteredEvents = selYear === 'all' ? data.events : data.events.filter(e => e.date?.startsWith(selYear))
    const filteredExpenses = selYear === 'all' ? data.expenses : data.expenses.filter(e => {
      const ev = data.events.find(ev => ev.id === e.event_id)
      return ev?.date?.startsWith(selYear)
    })
    const filteredInvoices = selYear === 'all' ? data.invoices : data.invoices.filter(i => {
      const ev = data.events.find(ev => ev.id === i.event_id)
      return ev?.date?.startsWith(selYear)
    })
    const filteredSponsors = selYear === 'all' ? data.sponsors : data.sponsors.filter(s => {
      const ev = data.events.find(ev => ev.id === s.event_id)
      return ev?.date?.startsWith(selYear)
    })

    // Recalculate totals for filtered year
    const yearNet = selYear === 'all'
      ? data.clients.reduce((a,c) => a+cliNet(c.id), 0)
      : filteredEvents.reduce((a,ev) => a+evtNet(ev.id), 0) + data.extraCommissions.filter(ec => filteredEvents.some(ev => ev.id === ec.event_id)).reduce((a,ec) => a+Number(ec.amount), 0)
    const yearSpent = filteredExpenses.reduce((a,e) => a+Number(e.amount), 0)
    const pendingInvs = filteredInvoices.filter(i => i.status==='Pending' && Number(i.amount)>0)
    const pendingTotal = pendingInvs.reduce((a,i) => a+Number(i.amount), 0)
    const pendingSps = filteredSponsors.filter(s => s.status==='Pending' && !s.joy_contribution && Number(s.amount)>0)
    const pendingSpTotal = pendingSps.reduce((a,s) => a+Number(s.amount), 0)

    // Per-client stats for selected year
    const clientYearNet = cid => selYear === 'all' ? cliNet(cid) : filteredEvents.filter(e => e.client_id === cid).reduce((a,ev) => a+evtNet(ev.id), 0) + data.extraCommissions.filter(ec => filteredEvents.some(ev => ev.id === ec.event_id && ev.client_id === cid)).reduce((a,ec) => a+Number(ec.amount), 0)
    const clientYearSpent = cid => filteredExpenses.filter(e => e.client_id === cid).reduce((a,e) => a+Number(e.amount), 0)
    const clientYearExtSp = cid => filteredSponsors.filter(s => s.client_id === cid && !s.joy_contribution).reduce((a,s) => a+Number(s.amount), 0)
    const clientYearSurplus = cid => {
      if (!isGcio(cid)) return null
      return filteredEvents.filter(e => e.client_id === cid).reduce((a,ev) => a+(evtSurplus(ev.id)||0), 0)
    }

    return (
      <div style={wrap}>
        <div style={{ marginBottom: 24, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 900, color: C.ink, margin: '0 0 4px', letterSpacing: '-0.04em' }}>Overview</h1>
            <p style={{ fontSize: 14, color: C.inkLight, margin: 0 }}>{filteredEvents.length} events · {data.clients.length} clients{selYear !== 'all' ? ` · ${selYear}` : ''}</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Btn size="sm" onClick={() => exportFinanceReport(selYear)}>⬇ Finance report</Btn>
          <Btn size="sm" onClick={() => exportFinanceCsv(selYear)}>⬇ CSV ledger</Btn>
          {/* Year filter tabs */}
          <div style={{ display: 'flex', gap: 6, background: C.borderLight, borderRadius: 12, padding: 4 }}>
            {['all', ...years].map(y => (
              <button key={y} onClick={() => setSelYear(y)} style={{ fontSize: 13, fontWeight: 700, padding: '6px 16px', borderRadius: 9, border: 'none', cursor: 'pointer', fontFamily: 'inherit', background: selYear === y ? C.white : 'transparent', color: selYear === y ? C.purple : C.inkFaint, boxShadow: selYear === y ? C.shadow : 'none', transition: 'all 0.15s' }}>
                {y === 'all' ? 'All time' : y}
              </button>
            ))}
          </div>
          </div>
        </div>

        <div style={grid4}>
          <StatCard label="Joy's net commission" value={fmt(yearNet)} color={C.purple} />
          <StatCard label="Total spent (fronted)" value={fmt(yearSpent)} color={C.red} />
          <StatCard label="Pending invoices" value={fmt(pendingTotal)} color={pendingTotal > 0 ? C.amber : C.ink}
            sub={pendingInvs.length > 0 ? `${pendingInvs.length} invoice${pendingInvs.length > 1 ? 's' : ''} outstanding — click to view` : 'All paid up'}
            onClick={pendingTotal > 0 ? () => setShowPending(v => !v) : null} />
          <StatCard label="Pending sponsor payments" value={fmt(pendingSpTotal)} color={pendingSpTotal > 0 ? C.blue : C.ink}
            sub={pendingSps.length > 0 ? `${pendingSps.length} payment${pendingSps.length > 1 ? 's' : ''} outstanding — click to view` : 'All received'}
            onClick={pendingSpTotal > 0 ? () => setShowPendingSponsors(v => !v) : null} />
        </div>

        {showPendingSponsors && pendingSpTotal > 0 && (
          <Card noPad style={{ marginBottom: 28, border: `1.5px solid ${C.blueLight}` }}>
            <div style={{ padding: '16px 24px', borderBottom: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontWeight: 800, fontSize: 15, color: C.blue }}>Pending sponsor payments</span>
              <button onClick={() => setShowPendingSponsors(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.inkFaint, fontSize: 20, lineHeight: 1, padding: 0 }}>×</button>
            </div>
            <DataTable
              headers={['Client', 'Event', 'Sponsor', 'Amount', 'Notes', 'Invoice #', 'Link']}
              rows={[
                ...pendingSps.map(s => (
                  <tr key={s.id} style={{ cursor: 'pointer' }}
                    onClick={() => { const client = data.clients.find(c => c.id === s.client_id); const event = data.events.find(e => e.id === s.event_id); setPage('clients'); setClientDetail(client); setEventDetail(event); setShowPendingSponsors(false) }}
                    onMouseEnter={e => e.currentTarget.style.background = C.offWhite}
                    onMouseLeave={e => e.currentTarget.style.background = ''}>
                    <TD>{cName(s.client_id)}</TD>
                    <TD faint>{eName(s.event_id)}</TD>
                    <TD bold>{s.sponsor_name}</TD>
                    <TD bold color={C.blue}>{fmt(s.amount)}</TD>
                    <TD faint>{s.notes}</TD>
                    <TD faint>{s.invoice_number || '—'}</TD>
                    <TD>{s.payment_url ? <a href={s.payment_url} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()} style={{ color:C.purple, fontWeight:700, fontSize:12, textDecoration:'none' }}>View ↗</a> : <span style={{ color:C.inkFaint }}>—</span>}</TD>
                  </tr>
                )),
                <tr key="total" style={{ background: C.blueLight }}>
                  <td colSpan={3} style={{ padding: '12px 18px', fontWeight: 800, color: C.blue, fontSize: 13 }}>Total pending</td>
                  <td style={{ padding: '12px 18px', fontWeight: 800, color: C.blue, fontSize: 13 }}>{fmt(pendingSpTotal)}</td>
                  <td colSpan={3} style={{ padding: '12px 18px' }} />
                </tr>
              ]}
            />
          </Card>
        )}

        {showPending && pendingTotal > 0 && (
          <Card noPad style={{ marginBottom: 28, border: `1.5px solid ${C.amberLight}` }}>
            <div style={{ padding: '16px 24px', borderBottom: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontWeight: 800, fontSize: 15, color: C.amber }}>Outstanding invoices</span>
              <button onClick={() => setShowPending(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.inkFaint, fontSize: 20, lineHeight: 1, padding: 0 }}>×</button>
            </div>
            <DataTable
              headers={['Client', 'Event', 'Amount', 'Notes', 'Invoice #', 'Link']}
              rows={[
                ...pendingInvs.map(i => (
                  <tr key={i.id} style={{ cursor: 'pointer' }}
                    onClick={() => { const client = data.clients.find(c => c.id === i.client_id); const event = data.events.find(e => e.id === i.event_id); setPage('clients'); setClientDetail(client); setEventDetail(event); setShowPending(false) }}
                    onMouseEnter={e => e.currentTarget.style.background = C.offWhite}
                    onMouseLeave={e => e.currentTarget.style.background = ''}>
                    <TD>{cName(i.client_id)}</TD>
                    <TD faint>{eName(i.event_id)}</TD>
                    <TD bold color={C.amber}>{fmt(i.amount)}</TD>
                    <TD faint>{i.notes}</TD>
                    <TD faint>{i.invoice_number || '—'}</TD>
                    <TD>{i.invoice_url ? <a href={i.invoice_url} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()} style={{ color:C.purple, fontWeight:700, fontSize:12, textDecoration:'none' }}>View ↗</a> : <span style={{ color:C.inkFaint }}>—</span>}</TD>
                  </tr>
                )),
                <tr key="total" style={{ background: C.amberLight }}>
                  <td colSpan={2} style={{ padding: '12px 18px', fontWeight: 800, color: C.amber, fontSize: 13 }}>Total outstanding</td>
                  <td style={{ padding: '12px 18px', fontWeight: 800, color: C.amber, fontSize: 13 }}>{fmt(pendingTotal)}</td>
                  <td colSpan={3} style={{ padding: '12px 18px' }} />
                </tr>
              ]}
            />
          </Card>
        )}

        <SectionTitle action={<Btn size="sm" onClick={load}>↻ Refresh</Btn>}>Clients</SectionTitle>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {data.clients.map(c => {
            const surplus = clientYearSurplus(c.id)
            const jc = filteredSponsors.filter(s => s.client_id === c.id && s.joy_contribution).reduce((a,s) => a+Number(s.amount), 0)
            const pending = filteredInvoices.filter(i => i.client_id === c.id && i.status === 'Pending' && Number(i.amount) > 0).reduce((a,i) => a+Number(i.amount), 0)
            const evCount = filteredEvents.filter(e => e.client_id === c.id).length
            if (selYear !== 'all' && evCount === 0) return null
            return (
              <Card key={c.id} onClick={() => { setClientDetail(c); setPage('clients') }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 16, fontWeight: 800, color: C.ink, letterSpacing: '-0.02em' }}>{c.name}</span>
                    </div>
                    <div style={{ fontSize: 13, color: C.inkFaint, marginTop: 5 }}>
                      {evCount} event{evCount !== 1 ? 's' : ''}{selYear !== 'all' ? ` in ${selYear}` : ''}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 32, textAlign: 'right', flexShrink: 0 }}>
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 800, color: C.red, letterSpacing: '-0.02em' }}>{fmt(clientYearSpent(c.id))}</div>
                      <div style={{ fontSize: 11, color: C.inkFaint, marginTop: 2, textTransform: 'uppercase', letterSpacing: '0.05em' }}>spent</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 800, color: C.purple, letterSpacing: '-0.02em' }}>{fmt(clientYearNet(c.id))}{jc > 0 && <span style={{ fontSize: 11, color: C.red, marginLeft: 4 }}>(-{fmt(jc)})</span>}</div>
                      <div style={{ fontSize: 11, color: C.inkFaint, marginTop: 2, textTransform: 'uppercase', letterSpacing: '0.05em' }}>commission</div>
                    </div>
                    {c.gcio_style
                      ? <div><div style={{ fontSize: 15, fontWeight: 800, color: (surplus||0) >= 0 ? C.green : C.red, letterSpacing: '-0.02em' }}>{fmt(surplus||0)}</div><div style={{ fontSize: 11, color: C.inkFaint, marginTop: 2, textTransform: 'uppercase', letterSpacing: '0.05em' }}>surplus</div></div>
                      : <div><div style={{ fontSize: 15, fontWeight: 800, color: C.amber, letterSpacing: '-0.02em' }}>{fmt(pending)}</div><div style={{ fontSize: 11, color: C.inkFaint, marginTop: 2, textTransform: 'uppercase', letterSpacing: '0.05em' }}>invoices</div></div>
                    }
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      </div>
    )
  }

  // ── Client detail ────────────────────────────────────────────────────────────
  const renderClientDetail = client => {
    const events = data.events.filter(e => e.client_id === client.id).sort((a,b) => b.date?.localeCompare(a.date))
    const surplus = cliSurplus(client.id)
    return (
      <div style={wrap}>
        <BackLink label="All clients" onClick={() => setClientDetail(null)} />
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 28, gap: 12, flexWrap: 'wrap' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: 26, fontWeight: 900, color: C.ink, margin: 0, letterSpacing: '-0.04em' }}>{client.name}</h1>
              <Pill bg={C.purpleLight} color={C.purpleMid}>{client.service_rate}% commission</Pill>
              {client.gcio_style && <Pill bg={C.blueLight} color={C.blue}>GCIO-style</Pill>}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginTop: 8, fontSize: 13, color: C.inkFaint }}>
              {client.contact && <span>{client.contact}</span>}
              {client.email && <a href={`mailto:${client.email}`} style={{ color: C.inkFaint, textDecoration: 'none' }}>{client.email}</a>}
              {client.agreement_url
                ? <a href={client.agreement_url} target="_blank" rel="noreferrer" style={{ color: C.green, fontWeight: 700, textDecoration: 'none' }}>Signed agreement ↗</a>
                : <span style={{ color: C.amber, fontWeight: 600 }}>No signed agreement on file</span>}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
            <Btn size="sm" onClick={() => exportClientPDF(client)}>⬇ Export</Btn>
            {(() => {
              const yrs = [...new Set(events.map(e => e.date?.slice(0,4)).filter(Boolean))].sort((a,b) => b.localeCompare(a))
              const y = pnlYear && (pnlYear === 'all' || yrs.includes(pnlYear)) ? pnlYear : (yrs[0] || 'all')
              return <div style={{ display: 'flex', alignItems: 'center', border: `1px solid ${C.border}`, borderRadius: 10, overflow: 'hidden', background: C.white }}>
                <select value={y} onChange={e => setPnlYear(e.target.value)} aria-label="P&L year" style={{ fontSize: 12, fontWeight: 600, fontFamily: 'inherit', border: 'none', background: 'transparent', padding: '6px 8px', color: C.ink, cursor: 'pointer' }}>
                  {yrs.map(yr => <option key={yr} value={yr}>{yr}</option>)}
                  <option value="all">All years</option>
                </select>
                <button onClick={() => exportClientPnlPDF(client, y)} style={{ fontSize: 12, fontWeight: 700, fontFamily: 'inherit', border: 'none', borderLeft: `1px solid ${C.border}`, background: 'transparent', padding: '7px 12px', cursor: 'pointer', color: C.purple }}>⬇ P&amp;L</button>
              </div>
            })()}
            <Btn size="sm" onClick={() => openModal('editClient', { id: client.id, name: client.name, contact: client.contact, email: client.email, service_rate: client.service_rate, gcio_style: client.gcio_style, agreement_url: client.agreement_url })}>Edit client</Btn>
            <button onClick={async () => {
              if (!confirm('Delete ' + client.name + ' and ALL their events, expenses, invoices and sponsors? This cannot be undone.')) return
              await supabase.from('clients').delete().eq('id', client.id)
              setClientDetail(null)
              await load()
            }} style={{ fontSize: 12, color: C.red, background: C.redLight, border: 'none', borderRadius: 10, padding: '7px 14px', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600, flexShrink: 0 }}>Delete client</button>
          </div>
        </div>
        <div style={grid4}>
          <StatCard label="Total spent" value={fmt(cliSpent(client.id))} color={C.red} />
          <StatCard label="Joy net commission" value={fmt(cliNet(client.id))} color={C.purple} />
          {client.gcio_style
            ? <><StatCard label="Total sponsor income" value={fmt(data.sponsors.filter(s => s.client_id === client.id).reduce((a,s) => a+Number(s.amount),0))} color={C.blue} />
               <StatCard label={`Surplus to ${client.name}`} value={fmt(surplus||0)} color={(surplus||0) >= 0 ? C.green : C.red} /></>
            : <><StatCard label="Events" value={events.length} /><div /></>
          }
        </div>
        <SectionTitle action={<Btn size="sm" onClick={() => openModal('addEvent', { client_id: client.id })}>+ Add event</Btn>}>
          Events ({events.length})
        </SectionTitle>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {events.map(ev => {
            const surplus = evtSurplus(ev.id)
            return (
              <Card key={ev.id} onClick={() => setEventDetail(ev)}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                      <span style={{ fontSize: 15, fontWeight: 700, color: C.ink }}>{ev.name}</span>
                      {ev.commission_waived && <Pill bg={C.borderLight} color={C.inkLight}>waived</Pill>}
                      {billingPill(ev.id)}
                    </div>
                    <div style={{ fontSize: 13, color: C.inkFaint }}>{evtDateLabel(ev)} · {ev.city}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 28, textAlign: 'right', flexShrink: 0 }}>
                    <div><div style={{ fontSize: 14, fontWeight: 800, color: C.red }}>{fmt(evtSpent(ev.id))}</div><div style={{ fontSize: 11, color: C.inkFaint, marginTop: 2, textTransform: 'uppercase', letterSpacing: '0.05em' }}>spent</div></div>
                    <div><div style={{ fontSize: 14, fontWeight: 800, color: C.purple }}>{fmt(evtNet(ev.id))}</div><div style={{ fontSize: 11, color: C.inkFaint, marginTop: 2, textTransform: 'uppercase', letterSpacing: '0.05em' }}>commission</div></div>
                    {client.gcio_style && surplus !== null && <div><div style={{ fontSize: 14, fontWeight: 800, color: surplus >= 0 ? C.green : C.red }}>{fmt(surplus)}</div><div style={{ fontSize: 11, color: C.inkFaint, marginTop: 2, textTransform: 'uppercase', letterSpacing: '0.05em' }}>surplus</div></div>}
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      </div>
    )
  }

  // ── Event detail ─────────────────────────────────────────────────────────────
  const renderEventDetail = event => {
    const client = gc(event.client_id)
    const gcio = client.gcio_style
    const spent = evtSpent(event.id), gross = evtGross(event.id), jc = evtJoy(event.id), net = evtNet(event.id)
    const allSp = evtAllSp(event.id), surplus = evtSurplus(event.id)
    const extraComms = data.extraCommissions.filter(ec => ec.event_id === event.id)
    const exps = data.expenses.filter(e => e.event_id === event.id)
    const invs = data.invoices.filter(i => i.event_id === event.id)
    const spons = data.sponsors.filter(s => s.event_id === event.id)
    const commLabel = commLabelFor(event)

    return (
      <div style={wrap}>
        <BackLink label={client.name} onClick={() => setEventDetail(null)} />
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 28, gap: 16, flexWrap: 'wrap' }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 900, color: C.ink, margin: '0 0 8px', letterSpacing: '-0.03em' }}>{event.name}</h1>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <Pill bg={C.borderLight} color={C.inkMid}>{evtDateLabel(event)}</Pill>
              <Pill bg={C.borderLight} color={C.inkMid}>{event.city}</Pill>
              {billingPill(event.id)}
              {event.commission_waived && <Pill bg={C.borderLight} color={C.inkLight}>commission waived</Pill>}
            </div>
          </div>
          <div style={{ display:'flex', gap:8 }}>
            <Btn size="sm" onClick={() => exportEventPDF(event)}>⬇ Export</Btn>
            <Btn size="sm" onClick={() => openModal('editEvent', { id: event.id, name: event.name, date: event.date, end_date: event.end_date||event.date, city: event.city, location: event.location, commission_waived: event.commission_waived, commission_rate: event.commission_rate, commission_override: event.commission_override })}>Edit event</Btn>
          </div>
        </div>

        <div style={grid4}>
          <StatCard label="Spent (fronted)" value={fmt(spent)} color={C.red} />
          <StatCard label={`Gross commission (${commLabel})`} value={fmt(gross)} color={C.inkFaint} />
          {jc > 0 ? <StatCard label="Joy contribution (deducted)" value={'-' + fmt(jc)} color={C.red} /> : <div />}
          <div style={{ background:C.white, borderRadius:18, padding:'22px 24px', border:`1px solid ${C.border}`, boxShadow:C.shadow }}>
            <div style={{ fontSize:11, color:C.inkFaint, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.08em', marginBottom:10 }}>Joy net commission</div>
            <div style={{ fontSize:26, fontWeight:800, color:C.purple, letterSpacing:'-0.03em', lineHeight:1, marginBottom:12 }}>{fmt(net)}</div>
            {extraComms.length > 0 && (
              <div style={{ borderTop:`1px solid ${C.borderLight}`, paddingTop:10, marginBottom:10 }}>
                {extraComms.map(ec => (
                  <div key={ec.id} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', fontSize:12, marginBottom:6 }}>
                    <div>
                      <span style={{ color:C.inkMid, fontWeight:600 }}>{ec.description}</span>
                      {ec.notes && <span style={{ color:C.inkFaint, marginLeft:6 }}>{ec.notes}</span>}
                    </div>
                    <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                      <span style={{ color:C.green, fontWeight:700 }}>+{fmt(ec.amount)}</span>
                      <button onClick={() => openModal('editExtraCommission', { id:ec.id, client_id:ec.client_id, event_id:ec.event_id, description:ec.description, amount:ec.amount, date:ec.date, notes:ec.notes })} style={{ background:'none', border:'none', cursor:'pointer', color:C.inkFaint, fontSize:11, fontWeight:600, fontFamily:'inherit', padding:0 }}>edit</button>
                      <button onClick={() => del('extra_commissions', ec.id)} style={{ background:'none', border:'none', cursor:'pointer', color:C.red, fontSize:11, fontWeight:600, fontFamily:'inherit', padding:0 }}>×</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <button onClick={() => openModal('addExtraCommission', { client_id:event.client_id, event_id:event.id })} style={{ fontSize:12, color:C.purple, fontWeight:700, background:'none', border:`1.5px dashed ${C.purpleLight}`, borderRadius:8, padding:'5px 12px', cursor:'pointer', fontFamily:'inherit', width:'100%' }}>+ Add commission</button>
          </div>
        </div>

        {gcio && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
              <StatCard label="All sponsor income" value={fmt(allSp)} color={C.blue} />
              <StatCard label="Surplus to Global CIO" value={fmt(surplus||0)} color={(surplus||0) >= 0 ? C.green : C.red} />
            </div>
            <div style={{ background: C.purpleLight, borderRadius: 12, padding: '12px 18px', marginBottom: 24, fontSize: 13, color: C.purpleMid, borderLeft: `3px solid ${C.purple}` }}>
              {fmt(allSp)} sponsors − {fmt(spent)} expenses − {fmt(net)} net commission = <strong>{fmt(surplus||0)} to Global CIO</strong>
            </div>
          </>
        )}

        {/* Expenses */}
        <SectionTitle action={<Btn size="sm" onClick={() => openModal('addExpense', { client_id: event.client_id, event_id: event.id })}>+ Add expense</Btn>}>
          Expenses
        </SectionTitle>
        <div style={{ marginBottom: 32 }}>
          <DataTable
            headers={['Date', 'Category', 'Vendor', 'Description', 'Amount', 'Receipt', 'Modified', '']}
            rows={exps.map(e => (
              <tr key={e.id} onMouseEnter={ev => ev.currentTarget.style.background = C.offWhite} onMouseLeave={ev => ev.currentTarget.style.background = ''}>
                <TD faint nowrap>{e.date}</TD>
                <TD><CategoryPill cat={e.category} /></TD>
                <TD>{e.vendor}</TD>
                <TD faint>{e.description}</TD>
                <TD bold>{fmt(e.amount)}</TD>
                <TD>{e.receipt_url ? <a href={e.receipt_url} target="_blank" rel="noreferrer" style={{ color: C.purple, fontWeight: 700, fontSize: 12, textDecoration: 'none' }}>View ↗</a> : <span style={{ color: C.inkFaint }}>—</span>}</TD>
                <TD faint nowrap>{fmtTime(e.updated_at)}</TD>
                <td style={{ padding: '8px 18px', borderBottom: `1px solid ${C.borderLight}`, whiteSpace: 'nowrap' }}>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <Btn size="sm" onClick={() => openModal('editExpense', { id: e.id, client_id: e.client_id, event_id: e.event_id, description: e.description, amount: e.amount, date: e.date, category: e.category, vendor: e.vendor, receipt_url: e.receipt_url })}>Edit</Btn>
                    <Btn size="sm" danger onClick={() => del('expenses', e.id)}>Delete</Btn>
                  </div>
                </td>
              </tr>
            ))}
          />
        </div>

        {/* Invoices */}
        <SectionTitle action={<Btn size="sm" onClick={() => openModal('addInvoice', { client_id: event.client_id, event_id: event.id })}>+ Add invoice</Btn>}>
          Invoices sent
        </SectionTitle>
        <div style={{ marginBottom: 32 }}>
          <DataTable
            headers={['Date', 'Amount', 'Status', 'Notes', 'Invoice #', 'Link', 'Modified', '']}
            rows={invs.map(i => (
              <tr key={i.id} onMouseEnter={ev => ev.currentTarget.style.background = C.offWhite} onMouseLeave={ev => ev.currentTarget.style.background = ''}>
                <TD faint nowrap>{i.date}</TD>
                <TD bold>{fmt(i.amount)}</TD>
                <TD><StatusPill status={i.status} /></TD>
                <TD faint>{i.notes}</TD>
                <TD faint>{i.invoice_number || '—'}</TD>
                <TD>{i.invoice_url ? <a href={i.invoice_url} target="_blank" rel="noreferrer" style={{ color:C.purple, fontWeight:700, fontSize:12, textDecoration:'none' }}>View ↗</a> : <span style={{ color:C.inkFaint }}>—</span>}</TD>
                <TD faint nowrap>{fmtTime(i.updated_at)}</TD>
                <td style={{ padding: '8px 18px', borderBottom: `1px solid ${C.borderLight}`, whiteSpace: 'nowrap' }}>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <Btn size="sm" onClick={() => openModal('editInvoice', { id: i.id, amount: i.amount, date: i.date, status: i.status, notes: i.notes, invoice_number: i.invoice_number, invoice_url: i.invoice_url })}>Edit</Btn>
                    <Btn size="sm" danger onClick={() => del('invoices', i.id)}>Delete</Btn>
                  </div>
                </td>
              </tr>
            ))}
          />
        </div>

        {/* Sponsors */}
        {(gcio || spons.length > 0) && (
          <>
            <SectionTitle action={<Btn size="sm" onClick={() => openModal('addSponsor', { client_id: event.client_id, event_id: event.id })}>+ Add sponsor</Btn>}>
              Sponsor payments
            </SectionTitle>
            <DataTable
              headers={['Date', 'Sponsor', 'Amount', 'Status', 'Type', 'Notes', 'Invoice #', 'Link', '']}
              rows={spons.map(sp => (
                <tr key={sp.id} onMouseEnter={ev => ev.currentTarget.style.background = C.offWhite} onMouseLeave={ev => ev.currentTarget.style.background = ''}>
                  <TD faint nowrap>{sp.date}</TD>
                  <TD bold>{sp.sponsor_name}</TD>
                  <TD bold color={sp.joy_contribution ? C.amber : C.blue}>{fmt(sp.amount)}</TD>
                  <TD><StatusPill status={sp.status} /></TD>
                  <TD>{sp.joy_contribution ? <Pill bg={C.amberLight} color={C.amber}>Joy contrib</Pill> : <span style={{ color: C.inkFaint, fontSize: 12 }}>External</span>}</TD>
                  <TD faint>{sp.notes}</TD>
                  <TD faint>{sp.invoice_number || '—'}</TD>
                  <TD>{sp.payment_url ? <a href={sp.payment_url} target="_blank" rel="noreferrer" style={{ color:C.purple, fontWeight:700, fontSize:12, textDecoration:'none' }}>View ↗</a> : <span style={{ color:C.inkFaint }}>—</span>}</TD>
                  <td style={{ padding: '8px 18px', borderBottom: `1px solid ${C.borderLight}`, whiteSpace: 'nowrap' }}>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <Btn size="sm" onClick={() => openModal('editSponsor', { id: sp.id, sponsor_name: sp.sponsor_name, amount: sp.amount, date: sp.date, status: sp.status, joy_contribution: sp.joy_contribution, notes: sp.notes, invoice_number: sp.invoice_number, payment_url: sp.payment_url })}>Edit</Btn>
                      <Btn size="sm" danger onClick={() => del('sponsors', sp.id)}>Delete</Btn>
                    </div>
                  </td>
                </tr>
              ))}
            />
          </>
        )}
      </div>
    )
  }

  // ── All Expenses ─────────────────────────────────────────────────────────────
  const renderAllExpenses = () => (
    <div style={wrap}>
      <SectionTitle action={<Btn size="sm" onClick={() => openModal('addExpense', { client_id: data.clients[0]?.id, event_id: data.events[0]?.id })}>+ Add expense</Btn>}>
        All expenses ({data.expenses.length})
      </SectionTitle>
      <DataTable
        headers={['Date', 'Client', 'Event', 'Category', 'Vendor', 'Amount', 'Receipt', 'Modified', '']}
        rows={data.expenses.map(e => (
          <tr key={e.id} onMouseEnter={ev => ev.currentTarget.style.background = C.offWhite} onMouseLeave={ev => ev.currentTarget.style.background = ''}>
            <TD faint nowrap>{e.date}</TD>
            <TD>{cName(e.client_id)}</TD>
            <TD faint>{eName(e.event_id)}</TD>
            <TD><CategoryPill cat={e.category} /></TD>
            <TD>{e.vendor}</TD>
            <TD bold>{fmt(e.amount)}</TD>
            <TD>{e.receipt_url ? <a href={e.receipt_url} target="_blank" rel="noreferrer" style={{ color: C.purple, fontWeight: 700, fontSize: 12, textDecoration: 'none' }}>View ↗</a> : <span style={{ color: C.inkFaint }}>—</span>}</TD>
            <TD faint nowrap>{fmtTime(e.updated_at)}</TD>
            <td style={{ padding: '8px 18px', borderBottom: `1px solid ${C.borderLight}`, whiteSpace: 'nowrap' }}>
              <div style={{ display: 'flex', gap: 6 }}>
                <Btn size="sm" onClick={() => openModal('editExpense', { id: e.id, client_id: e.client_id, event_id: e.event_id, description: e.description, amount: e.amount, date: e.date, category: e.category, vendor: e.vendor, receipt_url: e.receipt_url })}>Edit</Btn>
                <Btn size="sm" danger onClick={() => del('expenses', e.id)}>Delete</Btn>
              </div>
            </td>
          </tr>
        ))}
      />
    </div>
  )

  // ── All Invoices ──────────────────────────────────────────────────────────────
  const renderAllInvoices = () => (
    <div style={wrap}>
      <SectionTitle action={<Btn size="sm" onClick={() => openModal('addInvoice', { client_id: data.clients[0]?.id, event_id: data.events[0]?.id })}>+ Add invoice</Btn>}>
        All invoices ({data.invoices.length})
      </SectionTitle>
      <DataTable
        headers={['Date', 'Client', 'Event', 'Amount', 'Status', 'Notes', 'Invoice #', 'Link', 'Modified', '']}
        rows={data.invoices.map(i => (
          <tr key={i.id} onMouseEnter={ev => ev.currentTarget.style.background = C.offWhite} onMouseLeave={ev => ev.currentTarget.style.background = ''}>
            <TD faint nowrap>{i.date}</TD>
            <TD>{cName(i.client_id)}</TD>
            <TD faint>{eName(i.event_id)}</TD>
            <TD bold>{fmt(i.amount)}</TD>
            <TD><StatusPill status={i.status} /></TD>
            <TD faint>{i.notes}</TD>
            <TD faint>{i.invoice_number || '—'}</TD>
            <TD>{i.invoice_url ? <a href={i.invoice_url} target="_blank" rel="noreferrer" style={{ color:C.purple, fontWeight:700, fontSize:12, textDecoration:'none' }}>View ↗</a> : <span style={{ color:C.inkFaint }}>—</span>}</TD>
            <TD faint nowrap>{fmtTime(i.updated_at)}</TD>
            <td style={{ padding: '8px 18px', borderBottom: `1px solid ${C.borderLight}`, whiteSpace: 'nowrap' }}>
              <div style={{ display: 'flex', gap: 6 }}>
                <Btn size="sm" onClick={() => openModal('editInvoice', { id: i.id, amount: i.amount, date: i.date, status: i.status, notes: i.notes, invoice_number: i.invoice_number, invoice_url: i.invoice_url })}>Edit</Btn>
                <Btn size="sm" danger onClick={() => del('invoices', i.id)}>Delete</Btn>
              </div>
            </td>
          </tr>
        ))}
      />
    </div>
  )

  // ── All Sponsors ──────────────────────────────────────────────────────────────
  const renderAllSponsors = () => {
    const pending = data.sponsors.filter(s => s.status==='Pending' && !s.joy_contribution)
    const pendingTotal = pending.reduce((a,s) => a+Number(s.amount), 0)
    const extPaid = data.sponsors.filter(s => !s.joy_contribution && s.status==='Paid').reduce((a,s) => a+Number(s.amount), 0)
    const extPending = data.sponsors.filter(s => !s.joy_contribution && s.status==='Pending').reduce((a,s) => a+Number(s.amount), 0)
    const joyTotal = data.sponsors.filter(s => s.joy_contribution).reduce((a,s) => a+Number(s.amount), 0)
    return (
      <div style={wrap}>
        <div style={grid4}>
          <StatCard label="External sponsors received" value={fmt(extPaid)} color={C.blue} />
          <StatCard label="External sponsors pending" value={fmt(extPending)} color={C.amber} />
          <StatCard label="Joy contributions" value={fmt(joyTotal)} color={C.amber} />
          <StatCard label="Total entries" value={data.sponsors.length} />
        </div>
        {pending.length > 0 && (
          <div style={{ marginBottom: 32 }}>
            <SectionTitle>Pending — Global CxO Circle</SectionTitle>
            <DataTable
              headers={['Event', 'Sponsor', 'Amount', 'Notes']}
              rows={[
                ...pending.map(sp => (
                  <tr key={sp.id} onMouseEnter={e => e.currentTarget.style.background = C.offWhite} onMouseLeave={e => e.currentTarget.style.background = ''}>
                    <TD faint>{eName(sp.event_id)}</TD>
                    <TD bold>{sp.sponsor_name}</TD>
                    <TD bold color={C.amber}>{fmt(sp.amount)}</TD>
                    <TD faint>{sp.notes}</TD>
                  </tr>
                )),
                <tr key="total" style={{ background: C.amberLight }}>
                  <td colSpan={2} style={{ padding: '12px 18px', fontWeight: 800, color: C.amber, fontSize: 13 }}>Total pending</td>
                  <td style={{ padding: '12px 18px', fontWeight: 800, color: C.amber, fontSize: 13 }}>{fmt(pendingTotal)}</td>
                  <td style={{ padding: '12px 18px' }} />
                </tr>
              ]}
            />
          </div>
        )}
        <SectionTitle action={<Btn size="sm" onClick={() => openModal('addSponsor', { client_id: data.clients[0]?.id, event_id: data.events[0]?.id })}>+ Add sponsor</Btn>}>
          All sponsor payments
        </SectionTitle>
        <DataTable
          headers={['Date', 'Event', 'Sponsor', 'Amount', 'Status', 'Type', 'Notes', 'Invoice #', 'Link', '']}
          rows={data.sponsors.map(sp => (
            <tr key={sp.id} onMouseEnter={e => e.currentTarget.style.background = C.offWhite} onMouseLeave={e => e.currentTarget.style.background = ''}>
              <TD faint nowrap>{sp.date}</TD>
              <TD faint>{eName(sp.event_id)}</TD>
              <TD bold>{sp.sponsor_name}</TD>
              <TD bold color={sp.joy_contribution ? C.amber : C.blue}>{fmt(sp.amount)}</TD>
              <TD><StatusPill status={sp.status} /></TD>
              <TD>{sp.joy_contribution ? <Pill bg={C.amberLight} color={C.amber}>Joy contrib</Pill> : <span style={{ color: C.inkFaint, fontSize: 12 }}>External</span>}</TD>
              <TD faint>{sp.notes}</TD>
              <TD faint>{sp.invoice_number || '—'}</TD>
              <TD>{sp.payment_url ? <a href={sp.payment_url} target="_blank" rel="noreferrer" style={{ color:C.purple, fontWeight:700, fontSize:12, textDecoration:'none' }}>View ↗</a> : <span style={{ color:C.inkFaint }}>—</span>}</TD>
              <td style={{ padding: '8px 18px', borderBottom: `1px solid ${C.borderLight}`, whiteSpace: 'nowrap' }}>
                <div style={{ display: 'flex', gap: 6 }}>
                  <Btn size="sm" onClick={() => openModal('editSponsor', { id: sp.id, sponsor_name: sp.sponsor_name, amount: sp.amount, date: sp.date, status: sp.status, joy_contribution: sp.joy_contribution, notes: sp.notes, invoice_number: sp.invoice_number, payment_url: sp.payment_url })}>Edit</Btn>
                  <Btn size="sm" danger onClick={() => del('sponsors', sp.id)}>Delete</Btn>
                </div>
              </td>
            </tr>
          ))}
        />
      </div>
    )
  }


  // ── Calendar ─────────────────────────────────────────────────────────────────
  const renderCalendar = () => {
    const now = new Date()
    const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December']
    const dayNames = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']
    const firstDay = new Date(calYear, calMonth, 1).getDay()
    const pad2 = n => String(n).padStart(2,'0')
    const dstr = d => `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`
    const evStart = e => e.date
    const evEnd = e => e.end_date || e.date
    const overlaps = (a1,a2,b1,b2) => a1 <= b2 && a2 >= b1
    const gridStart = new Date(calYear, calMonth, 1 - firstDay)
    const cells = []
    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i)
      cells.push({ day: d.getDate(), current: d.getMonth() === calMonth, date: dstr(d) })
    }
    const weeks = [0,1,2,3,4,5].map(w => cells.slice(w*7, w*7+7))
    const monthStart = dstr(new Date(calYear, calMonth, 1))
    const monthEnd = dstr(new Date(calYear, calMonth + 1, 0))
    const eventsThisMonth = data.events.filter(e => e.date && overlaps(evStart(e), evEnd(e), monthStart, monthEnd))
    const clientColors = ['#330066','#1D4ED8','#059669','#D97706','#DC2626','#7C3AED','#0891B2','#B45309']
    const clientColor = cid => { const idx = data.clients.findIndex(c => c.id === cid); return clientColors[idx % clientColors.length] }
    const prevMonth = () => { if (calMonth === 0) { setCalMonth(11); setCalYear(y => y-1) } else setCalMonth(m => m-1) }
    const nextMonth = () => { if (calMonth === 11) { setCalMonth(0); setCalYear(y => y+1) } else setCalMonth(m => m+1) }
    const todayStr = now.toISOString().slice(0,10)
    const gridStartStr = cells[0].date, gridEndStr = cells[41].date
    const gridEvents = data.events.filter(e => e.date && overlaps(evStart(e), evEnd(e), gridStartStr, gridEndStr))
    const MAX_LANES = 3
    const lanes = {}
    const laneEnds = []
    ;[...gridEvents].sort((a,b) => {
      if (evStart(a) !== evStart(b)) return evStart(a) < evStart(b) ? -1 : 1
      const durA = new Date(evEnd(a)+'T12:00:00') - new Date(evStart(a)+'T12:00:00')
      const durB = new Date(evEnd(b)+'T12:00:00') - new Date(evStart(b)+'T12:00:00')
      return durB - durA
    }).forEach(e => {
      let lane = 0
      while (laneEnds[lane] !== undefined && laneEnds[lane] >= evStart(e)) lane++
      laneEnds[lane] = evEnd(e)
      lanes[e.id] = lane
    })
    const upcoming = data.events.filter(e => e.date && evEnd(e) >= todayStr).sort((a,b) => a.date.localeCompare(b.date)).slice(0,8)

    return (
      <div style={wrap}>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:24, flexWrap:'wrap', gap:12 }}>
          <div>
            <h1 style={{ fontSize:24, fontWeight:900, color:C.ink, margin:'0 0 4px', letterSpacing:'-0.04em' }}>Calendar</h1>
            <p style={{ fontSize:14, color:C.inkLight, margin:0 }}>{eventsThisMonth.length} event{eventsThisMonth.length !== 1 ? 's' : ''} this month</p>
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <button onClick={prevMonth} style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:10, width:36, height:36, cursor:'pointer', fontSize:18, display:'flex', alignItems:'center', justifyContent:'center' }}>‹</button>
            <span style={{ fontSize:17, fontWeight:800, color:C.ink, letterSpacing:'-0.02em', minWidth:200, textAlign:'center' }}>{monthNames[calMonth]} {calYear}</span>
            <button onClick={nextMonth} style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:10, width:36, height:36, cursor:'pointer', fontSize:18, display:'flex', alignItems:'center', justifyContent:'center' }}>›</button>
            <button onClick={() => { setCalMonth(now.getMonth()); setCalYear(now.getFullYear()) }}
              style={{ fontSize:13, padding:'7px 14px', borderRadius:10, border:`1px solid ${C.border}`, background:C.white, color:C.inkMid, cursor:'pointer', fontFamily:'inherit', fontWeight:600 }}>Today</button>
          </div>
        </div>

        <div style={{ display:'flex', gap:12, flexWrap:'wrap', marginBottom:18 }}>
          {data.clients.map((c,i) => (
            <div key={c.id} style={{ display:'flex', alignItems:'center', gap:6 }}>
              <div style={{ width:10, height:10, borderRadius:3, background:clientColors[i % clientColors.length] }} />
              <span style={{ fontSize:12, color:C.inkMid, fontWeight:500 }}>{c.name}</span>
            </div>
          ))}
        </div>

        <div style={{ background:C.white, borderRadius:18, border:`1px solid ${C.border}`, overflow:'hidden', boxShadow:C.shadow, marginBottom:28 }}>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', borderBottom:`1px solid ${C.border}`, background:C.offWhite }}>
            {dayNames.map(d => <div key={d} style={{ padding:'11px 0', textAlign:'center', fontSize:11, fontWeight:700, color:C.inkFaint, textTransform:'uppercase', letterSpacing:'0.08em' }}>{d}</div>)}
          </div>
          {weeks.map((week, wi) => {
            const weekStart = week[0].date, weekEnd = week[6].date
            const weekEvents = gridEvents.filter(e => overlaps(evStart(e), evEnd(e), weekStart, weekEnd))
            const visible = weekEvents.filter(e => lanes[e.id] < MAX_LANES)
            const overflowForDay = dateStr => weekEvents.filter(e => lanes[e.id] >= MAX_LANES && overlaps(evStart(e), evEnd(e), dateStr, dateStr)).length
            return (
              <div key={wi} style={{ position:'relative' }}>
                <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)' }}>
                  {week.map((cell, ci) => {
                    const isTod = cell.date === todayStr
                    return (
                      <div key={ci} style={{ minHeight:132, padding:'8px 8px', borderRight:ci!==6?`1px solid ${C.borderLight}`:'none', borderBottom:wi<5?`1px solid ${C.borderLight}`:'none', background:!cell.current?C.offWhite:C.white }}>
                        <div style={{ fontSize:13, fontWeight:isTod?800:400, color:isTod?C.white:!cell.current?C.inkFaint:C.ink, background:isTod?C.purple:'transparent', width:26, height:26, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center' }}>{cell.day}</div>
                      </div>
                    )
                  })}
                </div>
                <div style={{ position:'absolute', left:0, right:0, top:30, bottom:0, pointerEvents:'none' }}>
                  {visible.map(ev => {
                    const segStart = evStart(ev) < weekStart ? weekStart : evStart(ev)
                    const segEnd = evEnd(ev) > weekEnd ? weekEnd : evEnd(ev)
                    const colStart = week.findIndex(c => c.date === segStart)
                    const colEnd = week.findIndex(c => c.date === segEnd)
                    const startsHere = evStart(ev) === segStart
                    const endsHere = evEnd(ev) === segEnd
                    const lane = lanes[ev.id]
                    return (
                      <div key={ev.id}
                        onClick={() => { setPage('clients'); setClientDetail(data.clients.find(c => c.id === ev.client_id)); setEventDetail(ev) }}
                        title={ev.name}
                        style={{
                          position:'absolute', top:lane*22, height:18,
                          left:`calc(${colStart/7*100}% + ${startsHere?4:0}px)`,
                          width:`calc(${(colEnd-colStart+1)/7*100}% - ${(startsHere?4:0)+(endsHere?4:0)}px)`,
                          background:clientColor(ev.client_id), color:'white', fontSize:11, fontWeight:600,
                          borderRadius:`${startsHere?5:0}px ${endsHere?5:0}px ${endsHere?5:0}px ${startsHere?5:0}px`,
                          padding:'2px 6px', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', lineHeight:1.3,
                          cursor:'pointer', pointerEvents:'auto',
                        }}>{ev.name}</div>
                    )
                  })}
                  {week.map((cell, ci) => {
                    const n = overflowForDay(cell.date)
                    if (!n) return null
                    return (
                      <div key={ci+'-more'} style={{ position:'absolute', top:MAX_LANES*22, left:`${ci/7*100}%`, width:`${100/7}%`, fontSize:10, color:C.inkFaint, padding:'0 6px' }}>+{n} more</div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>

        {upcoming.length > 0 && (
          <>
            <SectionTitle>Upcoming events</SectionTitle>
            <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
              {upcoming.map(ev => {
                const client = gc(ev.client_id)
                const ongoing = ev.date < todayStr && evEnd(ev) >= todayStr
                const daysUntil = Math.ceil((new Date(ev.date+'T12:00:00') - new Date(todayStr+'T12:00:00')) / 86400000)
                return (
                  <Card key={ev.id} onClick={() => { setPage('clients'); setClientDetail(client); setEventDetail(ev) }}>
                    <div style={{ display:'flex', alignItems:'center', gap:14 }}>
                      <div style={{ width:4, height:44, borderRadius:4, background:clientColor(ev.client_id), flexShrink:0 }} />
                      <div style={{ flex:1, minWidth:0 }}>
                        <div style={{ fontWeight:700, fontSize:14, color:C.ink }}>{ev.name}</div>
                        <div style={{ fontSize:12, color:C.inkFaint, marginTop:2 }}>{client.name} · {ev.city}</div>
                      </div>
                      <div style={{ textAlign:'right', flexShrink:0 }}>
                        <div style={{ fontSize:13, fontWeight:700, color:C.ink }}>{evtDateLabel(ev)}</div>
                        <div style={{ fontSize:11, color:ongoing||daysUntil<=7?C.amber:C.inkFaint, fontWeight:600, marginTop:2 }}>
                          {ongoing?'Ongoing':daysUntil===0?'Today':daysUntil===1?'Tomorrow':`In ${daysUntil} days`}
                        </div>
                      </div>
                    </div>
                  </Card>
                )
              })}
            </div>
          </>
        )}
      </div>
    )
  }

  // ── Modal ─────────────────────────────────────────────────────────────────────
  const renderModal = () => {
    if (!modal) return null
    const titles = { addExtraCommission:'Add commission', editExtraCommission:'Edit commission', addClient:'New client', editClient:'Edit client', addEvent:'New event', editEvent:'Edit event', addExpense:'Add expense', editExpense:'Edit expense', addInvoice:'Invoice', editInvoice:'Edit invoice', addSponsor:'Add sponsor', editSponsor:'Edit sponsor' }
    return (
      <div style={{ position:'fixed', inset:0, background:'rgba(17,17,24,0.45)', backdropFilter:'blur(6px)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:200 }}
        onClick={e => e.target===e.currentTarget && closeModal()}>
        <div style={{ background:C.white, borderRadius:22, padding:32, width:460, maxHeight:'90vh', overflowY:'auto', boxShadow:'0 32px 80px rgba(0,0,0,0.22)' }}>
          <h2 style={{ fontSize:20, fontWeight:900, marginBottom:24, color:C.ink, letterSpacing:'-0.03em', margin:'0 0 24px' }}>{titles[modal]}</h2>

          {(modal==='addClient'||modal==='editClient') && <>
            <Field label="Company name"><input style={inputSt} value={form.name||''} onChange={e=>sf('name',e.target.value)} autoFocus /></Field>
            <Field label="Contact"><input style={inputSt} value={form.contact||''} onChange={e=>sf('contact',e.target.value)} placeholder="Contact name or phone" /></Field>
            <Field label="Email"><input style={inputSt} type="email" value={form.email||''} onChange={e=>sf('email',e.target.value)} placeholder="name@company.com" /></Field>
            <Field label="Commission rate (%)"><input style={inputSt} type="number" value={form.service_rate||10} onChange={e=>sf('service_rate',e.target.value)} /></Field>
            <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:16 }}><input type="checkbox" checked={!!form.gcio_style} onChange={e=>sf('gcio_style',e.target.checked)} /><label style={{ fontSize:14, color:C.ink }}>GCIO-style (sponsor income returned to client)</label></div>
            <Field label="Signed agreement" hint="Paste a Google Drive, Dropbox, or any URL"><input style={inputSt} value={form.agreement_url||''} onChange={e=>sf('agreement_url',e.target.value)} placeholder="https://drive.google.com/..." /></Field>
          </>}

          {(modal==='addEvent'||modal==='editEvent') && <>
            {modal==='addEvent' && <Field label="Client"><select style={inputSt} value={form.client_id||''} onChange={e=>sf('client_id',e.target.value)}>{data.clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>}
            <Field label="Event name"><input style={inputSt} value={form.name||''} onChange={e=>sf('name',e.target.value)} autoFocus /></Field>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
              <Field label="Start date"><input style={inputSt} type="date" value={form.date||''} onChange={e=>sf('date',e.target.value)} /></Field>
              <Field label="End date" hint="Leave blank for a single-day event"><input style={inputSt} type="date" min={form.date||''} value={form.end_date||''} onChange={e=>sf('end_date',e.target.value)} /></Field>
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
              <Field label="City"><input style={inputSt} value={form.city||''} onChange={e=>sf('city',e.target.value)} /></Field>
              <Field label="Location / venue"><input style={inputSt} value={form.location||''} onChange={e=>sf('location',e.target.value)} /></Field>
            </div>
            <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:16 }}><input type="checkbox" checked={!!form.commission_waived} onChange={e=>sf('commission_waived',e.target.checked)} /><label style={{ fontSize:14 }}>Commission waived</label></div>
            <Field label="Commission rate (%)" hint={`Leave blank to use ${cName(form.client_id)}'s default rate (${gc(form.client_id).service_rate}%)`}><input style={inputSt} type="number" value={form.commission_rate??''} onChange={e=>sf('commission_rate',e.target.value===''?null:e.target.value)} placeholder={`e.g. ${gc(form.client_id).service_rate}`} disabled={!!form.commission_waived} /></Field>
            <Field label="Commission override ($)" hint="Optional flat amount — overrides the % rate above"><input style={inputSt} type="number" value={form.commission_override??''} onChange={e=>sf('commission_override',e.target.value===''?null:e.target.value)} placeholder="e.g. 14450.16" disabled={!!form.commission_waived} /></Field>
            {modal==='editEvent' && (
              <div style={{ marginTop:8, paddingTop:16, borderTop:`1px solid ${C.border}` }}>
                <button onClick={async () => { if (!confirm('Delete this event? All expenses, invoices and sponsors for this event will also be deleted.')) return; closeModal(); await supabase.from('events').delete().eq('id', form.id); await load() }}
                  style={{ fontSize:13, color:C.red, background:C.redLight, border:'none', borderRadius:10, padding:'8px 16px', cursor:'pointer', fontFamily:'inherit', fontWeight:600 }}>
                  Delete this event
                </button>
              </div>
            )}
          </>}

          {(modal==='addExpense'||modal==='editExpense') && <>
            {!form.id && <>
              <Field label="Client"><select style={inputSt} value={form.client_id||''} onChange={e=>sf('client_id',e.target.value)}>{data.clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
              <Field label="Event"><select style={inputSt} value={form.event_id||''} onChange={e=>sf('event_id',e.target.value)}>{clientEvents.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select></Field>
            </>}
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
              <Field label="Amount ($)"><input style={inputSt} type="number" value={form.amount||''} onChange={e=>sf('amount',e.target.value)} autoFocus={!!form.id} /></Field>
              <Field label="Date"><input style={inputSt} type="date" value={form.date||''} onChange={e=>sf('date',e.target.value)} /></Field>
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
              <Field label="Category"><select style={inputSt} value={form.category||'Misc'} onChange={e=>sf('category',e.target.value)}>{['Venue','Food','Print','Travel','Swag','AV','Misc'].map(c=><option key={c}>{c}</option>)}</select></Field>
              <Field label="Vendor"><input style={inputSt} value={form.vendor||''} onChange={e=>sf('vendor',e.target.value)} /></Field>
            </div>
            <Field label="Description"><input style={inputSt} value={form.description||''} onChange={e=>sf('description',e.target.value)} /></Field>
            <Field label="Receipt link" hint="Paste a Google Drive, Dropbox, or any URL"><input style={inputSt} value={form.receipt_url||''} onChange={e=>sf('receipt_url',e.target.value)} placeholder="https://drive.google.com/..." /></Field>
          </>}

          {(modal==='addInvoice'||modal==='editInvoice') && <>
            {!form.id && <>
              <Field label="Client"><select style={inputSt} value={form.client_id||''} onChange={e=>sf('client_id',e.target.value)}>{data.clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
              <Field label="Event"><select style={inputSt} value={form.event_id||''} onChange={e=>sf('event_id',e.target.value)}>{clientEvents.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select></Field>
            </>}
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
              <Field label="Amount ($)"><input style={inputSt} type="number" value={form.amount||''} onChange={e=>sf('amount',e.target.value)} autoFocus /></Field>
              <Field label="Date"><input style={inputSt} type="date" value={form.date||''} onChange={e=>sf('date',e.target.value)} /></Field>
            </div>
            <Field label="Status"><select style={inputSt} value={form.status||'Pending'} onChange={e=>sf('status',e.target.value)}>{['Pending','Paid','Partial'].map(v=><option key={v}>{v}</option>)}</select></Field>
            <Field label="Notes"><input style={inputSt} value={form.notes||''} onChange={e=>sf('notes',e.target.value)} /></Field>
            <Field label="Invoice number (optional)"><input style={inputSt} value={form.invoice_number||''} onChange={e=>sf('invoice_number',e.target.value)} placeholder="e.g. INV-1042" /></Field>
            <Field label="Invoice link (optional)" hint="Paste a link to the invoice document"><input style={inputSt} value={form.invoice_url||''} onChange={e=>sf('invoice_url',e.target.value)} placeholder="https://drive.google.com/..." /></Field>
          </>}

          {(modal==='addExtraCommission'||modal==='editExtraCommission') && <>
            <Field label="Description" hint="e.g. Hotel rebate, Venue kickback"><input style={inputSt} value={form.description||''} onChange={e=>sf('description',e.target.value)} autoFocus /></Field>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
              <Field label="Amount ($)"><input style={inputSt} type="number" value={form.amount||''} onChange={e=>sf('amount',e.target.value)} /></Field>
              <Field label="Date"><input style={inputSt} type="date" value={form.date||''} onChange={e=>sf('date',e.target.value)} /></Field>
            </div>
            <Field label="Notes"><input style={inputSt} value={form.notes||''} onChange={e=>sf('notes',e.target.value)} /></Field>
          </>}

          {(modal==='addSponsor'||modal==='editSponsor') && <>
            {!form.id && <>
              <Field label="Client"><select style={inputSt} value={form.client_id||''} onChange={e=>sf('client_id',e.target.value)}>{data.clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
              <Field label="Event"><select style={inputSt} value={form.event_id||''} onChange={e=>sf('event_id',e.target.value)}>{clientEvents.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select></Field>
            </>}
            <Field label="Sponsor name"><input style={inputSt} value={form.sponsor_name||''} onChange={e=>sf('sponsor_name',e.target.value)} autoFocus /></Field>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
              <Field label="Amount ($)"><input style={inputSt} type="number" value={form.amount||''} onChange={e=>sf('amount',e.target.value)} /></Field>
              <Field label="Date"><input style={inputSt} type="date" value={form.date||''} onChange={e=>sf('date',e.target.value)} /></Field>
            </div>
            <Field label="Status"><select style={inputSt} value={form.status||'Paid'} onChange={e=>sf('status',e.target.value)}>{['Paid','Pending'].map(v=><option key={v}>{v}</option>)}</select></Field>
            <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:16 }}><input type="checkbox" checked={!!form.joy_contribution} onChange={e=>sf('joy_contribution',e.target.checked)} /><label style={{ fontSize:14 }}>Joy's own contribution (deducted from commission)</label></div>
            <Field label="Notes"><input style={inputSt} value={form.notes||''} onChange={e=>sf('notes',e.target.value)} /></Field>
            <Field label="Invoice number (optional)"><input style={inputSt} value={form.invoice_number||''} onChange={e=>sf('invoice_number',e.target.value)} placeholder="e.g. INV-1042" /></Field>
            <Field label="Payment link (optional)" hint="Paste a link to the payment confirmation"><input style={inputSt} value={form.payment_url||''} onChange={e=>sf('payment_url',e.target.value)} placeholder="https://drive.google.com/..." /></Field>
          </>}

          <div style={{ display:'flex', gap:10, justifyContent:'flex-end', marginTop:24, paddingTop:16, borderTop:`1px solid ${C.border}` }}>
            <Btn onClick={closeModal}>Cancel</Btn>
            <Btn variant="primary" onClick={save}>Save</Btn>
          </div>
        </div>
      </div>
    )
  }

  // ── Nav & layout ──────────────────────────────────────────────────────────────
  const tabs = ['dashboard','clients','expenses','invoices','sponsors','calendar']
  const tabLabels = ['Dashboard','Clients','All expenses','Invoices','Sponsors','Calendar']

  const renderPage = () => {
    if (loading) return <div style={{ textAlign:'center', padding:100, color:C.inkFaint, fontSize:14 }}>Loading your data...</div>
    if (page==='clients') {
      if (eventDetail) return renderEventDetail(eventDetail)
      if (clientDetail) return renderClientDetail(clientDetail)
      return (
        <div style={wrap}>
          <SectionTitle action={<Btn size="sm" onClick={() => openModal('addEvent', { client_id: data.clients[0]?.id })}>+ New event</Btn>}>
            Clients ({data.clients.length})
          </SectionTitle>
          <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
            {data.clients.map(c => {
              const surplus = cliSurplus(c.id)
              const pending = data.invoices.filter(i => i.client_id===c.id && i.status==='Pending' && Number(i.amount)>0).reduce((a,i) => a+Number(i.amount), 0)
              return (
                <Card key={c.id} onClick={() => setClientDetail(c)}>
                  <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:16 }}>
                    <div style={{ flex:1 }}>
                      <div style={{ display:'flex', alignItems:'center', gap:8, flexWrap:'wrap', marginBottom:4 }}>
                        <span style={{ fontSize:16, fontWeight:800, color:C.ink }}>{c.name}</span>
                      </div>
                      <div style={{ fontSize:13, color:C.inkFaint }}>
                        {data.events.filter(e => e.client_id===c.id).length} events
                        {c.email && <> · {c.email}</>}
                        {!c.agreement_url && <> · <span style={{ color:C.amber, fontWeight:600 }}>no agreement</span></>}
                      </div>
                    </div>
                    <div style={{ display:'flex', gap:28, textAlign:'right' }}>
                      <div><div style={{ fontSize:15, fontWeight:800, color:C.red }}>{fmt(cliSpent(c.id))}</div><div style={{ fontSize:11, color:C.inkFaint, marginTop:2, textTransform:'uppercase', letterSpacing:'0.05em' }}>spent</div></div>
                      <div><div style={{ fontSize:15, fontWeight:800, color:C.purple }}>{fmt(cliNet(c.id))}</div><div style={{ fontSize:11, color:C.inkFaint, marginTop:2, textTransform:'uppercase', letterSpacing:'0.05em' }}>commission</div></div>
                      {c.gcio_style
                        ? <div><div style={{ fontSize:15, fontWeight:800, color:(surplus||0)>=0?C.green:C.red }}>{fmt(surplus||0)}</div><div style={{ fontSize:11, color:C.inkFaint, marginTop:2, textTransform:'uppercase', letterSpacing:'0.05em' }}>surplus</div></div>
                        : <div><div style={{ fontSize:15, fontWeight:800, color:C.amber }}>{fmt(pending)}</div><div style={{ fontSize:11, color:C.inkFaint, marginTop:2, textTransform:'uppercase', letterSpacing:'0.05em' }}>invoices</div></div>
                      }
                    </div>
                  </div>
                </Card>
              )
            })}
          </div>
        </div>
      )
    }
    if (page==='calendar') return renderCalendar()
    if (page==='expenses') return renderAllExpenses()
    if (page==='invoices') return renderAllInvoices()
    if (page==='sponsors') return renderAllSponsors()
    return renderDashboard()
  }

  return (
    <div style={{ fontFamily:'-apple-system,BlinkMacSystemFont,"Inter","Segoe UI",sans-serif', fontSize:14, color:C.ink, background:C.offWhite, minHeight:'100vh' }}>
      {/* Topbar + tabs combined */}
      <div style={{ background:C.white, borderBottom:`1px solid ${C.border}`, padding:'0 32px', position:'sticky', top:0, zIndex:50, boxShadow:'0 1px 8px rgba(0,0,0,0.04)' }}>
        <div style={{ maxWidth:1200, margin:'0 auto', display:'flex', alignItems:'center', justifyContent:'space-between', height:54 }}>
          <div style={{ display:'flex', alignItems:'center', gap:32 }}>
            <div style={{ display:'flex', alignItems:'center', gap:10 }}>
              <JoyLogoDark size={22} />
              <span style={{ color:C.inkFaint, fontSize:13, fontWeight:500 }}>Event Tracker</span>
            </div>
            <div style={{ display:'flex', gap:2 }}>
              {tabs.map((t,i) => (
                <button key={t} onClick={() => navTo(t)} style={{
                  fontSize:13, padding:'6px 14px', cursor:'pointer', border:'none',
                  borderRadius:8,
                  color: page===t ? C.purple : C.inkFaint,
                  fontWeight: page===t ? 700 : 500,
                  background: page===t ? C.purpleLight : 'none',
                  fontFamily:'inherit', letterSpacing:'-0.01em',
                  transition:'all 0.15s'
                }}>{tabLabels[i]}</button>
              ))}
            </div>
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:8 }}>
            <button style={{ fontSize:13, padding:'7px 16px', borderRadius:10, border:`1.5px solid ${C.border}`, background:C.white, color:C.purple, cursor:'pointer', fontFamily:'inherit', fontWeight:700 }}
              onClick={() => openModal('addClient')}>+ New client</button>
            <button style={{ fontSize:13, padding:'7px 16px', borderRadius:10, border:'none', background:'none', color:C.inkFaint, cursor:'pointer', fontFamily:'inherit', fontWeight:600 }}
              onClick={async () => { await fetch('/api/logout', { method:'POST' }); window.location.href = '/login' }}>Log out</button>
          </div>
        </div>
      </div>

      {renderPage()}
      {renderModal()}
    </div>
  )
}
