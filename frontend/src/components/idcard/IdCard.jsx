import { forwardRef, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { toPng } from "html-to-image";
import { jsPDF } from "jspdf";
import { Download, FileDown, Printer, AlertCircle } from "lucide-react";
import Logo from "../common/Logo";
import { assetUrl } from "../../services/api";
import { formatDate } from "../../utils/validators";

// Student = blue card, Teacher = green card
export const IdCard = forwardRef(function IdCard({ person, type }, ref) {
  const isStudent = type === "student";
  const rows = isStudent
    ? [["Father", person.fatherName], ["DOB", formatDate(person.dob)], ["Class", `${person.classNo}-${person.section}`], ["Admission", person.admissionYear], ["ID No", person.userId], ["Address", person.address]]
    : [["Father/Husband", person.fatherName], ["DOB", formatDate(person.dob)], ["Designation", person.designation], ["Joined", person.joiningYear], ["ID No", person.userId], ["Address", person.address]];

  return (
    <div ref={ref} className={`idcard ${type}`}>
      <div className="idcard-head">
        <Logo size={44} />
        <div><b>CampusFlow</b><small>SCHOOL IDENTITY CARD</small></div>
      </div>
      <div className="idcard-photo"><img crossOrigin="anonymous" src={assetUrl(person.photoUrl)} alt={person.name} /></div>
      <h3>{person.name}</h3>
      <span className="idcard-role">{isStudent ? "STUDENT" : "TEACHER"}</span>
      <dl>
        {rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
      </dl>
      <div className="idcard-foot">
        <QRCodeSVG value={`CAMPUSFLOW:${person.userId}`} size={60} />
        <div className="idcard-sign"><i />Principal</div>
      </div>
    </div>
  );
});

// Card + Download PNG / PDF / Print. Profile incomplete ho to card nahi banta.
export default function IdCardView({ person, type }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  if (!person.profileComplete) {
    return (
      <div className="alert alert-warning" style={{ maxWidth: 520 }}>
        <AlertCircle size={16} style={{ verticalAlign: "-3px" }} /> <b>ID card not ready.</b> The ID card is generated automatically once the profile is 100% complete.
        <div style={{ marginTop: 6 }}>Missing: {(person.missingFields || []).join(", ")}</div>
      </div>
    );
  }

  const render = () => toPng(ref.current, { pixelRatio: 3, cacheBust: true });
  const save = async (kind) => {
    setBusy(kind); setError("");
    try {
      const dataUrl = await render();
      if (kind === "png") {
        const a = document.createElement("a"); a.href = dataUrl; a.download = `${person.userId}-id-card.png`; a.click();
      } else {
        const pdf = new jsPDF({ unit: "mm", format: [54, 85.6], orientation: "portrait" });
        pdf.addImage(dataUrl, "PNG", 0, 0, 54, 85.6);
        pdf.save(`${person.userId}-id-card.pdf`);
      }
    } catch { setError("Could not create the file. Please check that the photo is loading and try again."); }
    finally { setBusy(""); }
  };

  return (
    <div className="idcard-view">
      <div className="print-area"><IdCard ref={ref} person={person} type={type} /></div>
      <div className="idcard-actions no-print">
        <button className="btn btn-primary" disabled={Boolean(busy)} onClick={() => save("png")}><Download size={16} /> {busy === "png" ? "Preparing..." : "Download PNG"}</button>
        <button className="btn btn-light" disabled={Boolean(busy)} onClick={() => save("pdf")}><FileDown size={16} /> {busy === "pdf" ? "Preparing..." : "Download PDF"}</button>
        <button className="btn btn-light" onClick={() => window.print()}><Printer size={16} /> Print</button>
        {error && <div className="alert alert-error" style={{ margin: 0 }}>{error}</div>}
      </div>
    </div>
  );
}
