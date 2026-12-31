const { onDocumentWritten } = require('firebase-functions/v2/firestore');
const admin = require('firebase-admin');
admin.initializeApp();
const db = admin.firestore();

// Copy teacher attendance to a dedicated parent-facing collection.
// NISN is resolved from the teacher's own student master data.
exports.mirrorAttendanceForGuardians = onDocumentWritten(
  'users/{teacherUid}/log_absensi/{attendanceId}',
  async (event) => {
    const { teacherUid, attendanceId } = event.params;
    const target = db.collection('wali_absensi').doc(`${teacherUid}_${attendanceId}`);
    if (!event.data || !event.data.after.exists) {
      await target.delete().catch(() => {});
      return;
    }
    const log = event.data.after.data();
    if (!log || !log.idSiswa) return;
    const studentSnap = await db.doc(`users/${teacherUid}/data_siswa/${log.idSiswa}`).get();
    if (!studentSnap.exists) {
      console.warn('Student not found for attendance', teacherUid, attendanceId);
      return;
    }
    const student = studentSnap.data();
    if (!student.nisn) {
      console.warn('NISN missing for student', log.idSiswa);
      return;
    }
    await target.set({
      nisn: String(student.nisn),
      idSiswa: String(log.idSiswa),
      namaSiswa: String(log.namaSiswa || student.nama || ''),
      kelas: String(log.kelas || student.kelas || ''),
      tanggal: String(log.tanggal || log.waktu || ''),
      status: String(log.status || ''),
      mapel: String(log.mapel || ''),
      namaGuru: String(log.namaGuru || ''),
      teacherUid,
      sourceAttendanceId: attendanceId,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
  }
);
