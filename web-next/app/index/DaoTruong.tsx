'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './index.module.css';

// Cảnh 3D tám hòn đảo, mỗi đảo một trường. Nhúng qua iframe để trang chủ không
// phải mang importmap của three.js (điều hướng nội bộ về "/" vẫn chạy).
export default function DaoTruong({ my }: { my: string | null }) {
  const [hien, setHien] = useState(false);
  const khung = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const nghe = (e: MessageEvent) => {
      if (e.source === khung.current?.contentWindow && (e.data?.type === 'dao-xong' || e.data?.type === 'dao-loi')) setHien(true);
    };
    window.addEventListener('message', nghe);
    // Khung có thể dựng xong trước khi React gắn bộ nghe.
    const t = setTimeout(() => setHien(true), 2500);
    return () => { window.removeEventListener('message', nghe); clearTimeout(t); };
  }, []);
  return (
    <iframe
      ref={khung}
      className={`${styles.dao} ${hien ? styles.daoHien : ''}`}
      src={`/campus-proto/dao-truong.html${my ? `?my=${encodeURIComponent(my)}` : ''}`}
      title="Tám trường của Tizia"
    />
  );
}
