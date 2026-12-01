import "./indicator.css";

export function LiveStatus({ message }) {
  return (
    <>
      <span aria-hidden="true" className="liveMark">
        <span />
        <span />
        <span />
      </span>
      <span className="liveLabel" dir="auto">
        {message}
      </span>
    </>
  );
}
