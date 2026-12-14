require("dotenv").config({ quiet: true });

const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const Organizer = require("./models/organizerModel");
const Scholarship = require("./models/scholarshipModel");
const User = require("./models/userModel");

const ORGANIZERS = [
  { namaOrganisasi: "Yayasan Pendidikan Nusantara", jenisOrganisasi: "Yayasan", alamat: "Jakarta" },
  { namaOrganisasi: "Lembaga Teknologi Muda", jenisOrganisasi: "Lembaga pendidikan", alamat: "Bandung" },
  { namaOrganisasi: "Pusat Riset Indonesia", jenisOrganisasi: "Lembaga penelitian", alamat: "Yogyakarta" },
  { namaOrganisasi: "Dana Pendidikan Daerah", jenisOrganisasi: "Lembaga pemerintah", alamat: "Surabaya" },
  { namaOrganisasi: "Inovasi untuk Negeri", jenisOrganisasi: "Organisasi sosial", alamat: "Makassar" },
];

const SCHOLARSHIPS = [
  {
    namaBeasiswa: "Beasiswa Prestasi Nusantara",
    nominal: 10000000,
    jenjang: "S1",
    batasPendaftaran: "2027-06-30",
    persyaratan: ["IPK minimal 3.25", "Surat rekomendasi"],
  },
  {
    namaBeasiswa: "Beasiswa Teknologi Muda",
    nominal: 8000000,
    jenjang: "S1",
    batasPendaftaran: "2027-07-15",
    persyaratan: ["Portofolio proyek", "Surat keterangan aktif kuliah"],
  },
  {
    namaBeasiswa: "Beasiswa Riset Indonesia",
    nominal: 15000000,
    jenjang: "S2",
    batasPendaftaran: "2027-08-31",
    persyaratan: ["Proposal penelitian", "Transkrip akademik"],
  },
  {
    namaBeasiswa: "Beasiswa Pendidikan Daerah",
    nominal: 6000000,
    jenjang: "D3",
    batasPendaftaran: "2027-09-30",
    persyaratan: ["KTP daerah", "Surat keterangan tidak mampu"],
  },
  {
    namaBeasiswa: "Beasiswa Karya Inovasi",
    nominal: 12000000,
    jenjang: "S1",
    batasPendaftaran: "2027-10-31",
    persyaratan: ["Proposal inovasi", "Video presentasi"],
  },
];

const USERS = [
  { username: "demo_admin", password: "Admin12345", role: "admin" },
  { username: "demo_user1", password: "User12345", role: "user" },
  { username: "demo_user2", password: "User12345", role: "user" },
  { username: "demo_user3", password: "User12345", role: "user" },
];

async function main() {
  await mongoose.connect(process.env.DB_URI);
  await Scholarship.deleteMany({});
  await Organizer.deleteMany({});

  const organizers = await Organizer.insertMany(ORGANIZERS);
  const scholarships = SCHOLARSHIPS.map((scholarship, index) => ({
    ...scholarship,
    penyelenggara: organizers[index].namaOrganisasi,
    organizer: organizers[index]._id,
  }));
  await Scholarship.insertMany(scholarships);

  await Promise.all(USERS.map(async (user) => {
    const password = await bcrypt.hash(user.password, 10);
    await User.updateOne(
      { username: user.username },
      { $setOnInsert: { ...user, password } },
      { upsert: true },
    );
  }));

  console.log(
    `Seed selesai: ${organizers.length} organizer, ${scholarships.length} scholarship, ${USERS.length} akun contoh`,
  );
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error.message);
  await mongoose.disconnect();
  process.exit(1);
});