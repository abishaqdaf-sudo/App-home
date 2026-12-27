import { useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';

export default function KelolaHakAksesView() {
  const [akun, setAkun] = useState<any[]>([]);

  useEffect(() => {
    return onSnapshot(collection(db, 'user_approvals'), (snap) => {
      setAkun(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
  }, []);

  return (
    <div>
      {akun.map((item) => (
        <div key={item.id}>
          {item.name || item.email} — {item.status}
        </div>
      ))}
    </div>
  );
}
