import './skeleton.css';

export function LoadingSkeleton() {
  return (
    <div className="loadingSkeleton" aria-hidden="true">
      <span className="skeletonTitle" />
      <span />
      <span />
      <span className="skeletonShort" />
    </div>
  );
}
