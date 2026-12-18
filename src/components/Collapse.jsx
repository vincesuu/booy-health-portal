import { useEffect, useRef, useState } from 'react';

export default function Collapse({ open, id, children }) {
  const inner = useRef(null);
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setHeight(entry.target.getBoundingClientRect().height));
    observer.observe(inner.current);
    return () => observer.disconnect();
  }, []);
  return <div id={id} className="notice-collapse" style={{ height: open ? height : 0, opacity: open ? 1 : 0 }}
    aria-hidden={!open} inert={!open}>
    <div ref={inner}>{children}</div>
  </div>;
}
