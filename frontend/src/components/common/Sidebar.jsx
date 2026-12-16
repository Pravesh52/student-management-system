import { NavLink } from "react-router-dom";
import { X } from "lucide-react";
import Logo from "./Logo";

export default function Sidebar({ open, onClose, links, caption = "WORKSPACE" }) {
  return <>
    {open && <button className="sidebar-scrim" onClick={onClose} aria-label="Close menu"/>}
    <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
      <div className="brand"><Logo size={43}/><div><b>Campus<span>Flow</span></b><small>SCHOOL MANAGEMENT</small></div><button className="icon-btn sidebar-close" onClick={onClose}><X/></button></div>
      <div className="nav-caption">{caption}</div>
      <nav>{links.map(({to,label,icon:Icon}) => <NavLink key={to} to={to} onClick={onClose} className={({isActive}) => `nav-link ${isActive ? "active" : ""}`}><Icon size={19}/><span>{label}</span></NavLink>)}</nav>
      <div className="sidebar-bottom"><small className="version">CampusFlow · v2.0</small></div>
    </aside>
  </>;
}
