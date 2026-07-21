//src/components/ToastContainer.jsx
export default function ToastContainer({ toasts }) {
  return (
    <div className="toast-container">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.type}`}>
          {t.icon} {t.msg}
        </div>
      ))}
    </div>
  );
}
