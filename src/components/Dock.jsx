import { NavLink } from 'react-router-dom'

const items = [
  ['/', 'Home', 'M3 11 12 4l9 7v9h-6v-6H9v6H3z'],
  ['/products', 'Products', 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],
  ['/contact', 'Quote', 'M4 5h16v12H9l-5 4zM8 10h8M8 13h5'],
  ['/gallery', 'Gallery', 'M3 5h18v14H3zM3 16l5-5 5 5 3-3 5 5'],
  ['/about', 'About', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v6M12 7v1'],
]

// Thumb-reach navigation for phones and tablets.
export default function Dock() {
  return (
    <nav className="dock" aria-label="Quick navigation">
      {items.map(([to, label, d]) => (
        <NavLink key={to} to={to} end className={({ isActive }) => `${label === 'Quote' ? 'main ' : ''}${isActive ? 'active' : ''}`}>
          <svg viewBox="0 0 24 24"><path d={d} /></svg><span>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
