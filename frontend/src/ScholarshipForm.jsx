import { useState } from 'react';

function ScholarshipForm({ scholarship, organizers, busy, error: submissionError, onClose, onSave }) {
  const [form, setForm] = useState(() => ({
    scholarship: {
      namaBeasiswa: scholarship?.namaBeasiswa || '',
      nominal: scholarship?.nominal ? String(scholarship.nominal) : '',
      jenjang: scholarship?.jenjang || 'S1',
      batasPendaftaran: scholarship?.batasPendaftaran?.slice(0, 10) || '',
      persyaratanText: scholarship?.persyaratan?.join('\n') || '',
    },
    relation: { organizerId: scholarship?.organizer?._id || organizers[0]?._id || '' },
  }));
  const [fieldErrors, setFieldErrors] = useState({});
  const data = form.scholarship;

  function updateField(event) {
    const { name, value } = event.target;
    if (name === 'organizerId') {
      setForm((current) => ({
        ...current,
        relation: { ...current.relation, organizerId: value },
      }));
    } else {
      setForm((current) => ({
        ...current,
        scholarship: { ...current.scholarship, [name]: value },
      }));
    }
    setFieldErrors((current) => ({ ...current, [name]: '' }));
  }

  function updateNominal(event) {
    const digits = event.target.value.replace(/\D/g, '');
    setForm((current) => ({
      ...current,
      scholarship: { ...current.scholarship, nominal: digits },
    }));
    setFieldErrors((current) => ({ ...current, nominal: '' }));
  }

  function validateForm() {
    const errors = {};
    const nominal = Number(data.nominal);
    const validLevels = ['D3', 'S1', 'S2', 'S3'];

    if (!data.namaBeasiswa.trim()) errors.namaBeasiswa = 'Nama beasiswa wajib diisi.';
    else if (data.namaBeasiswa.trim().length > 140) errors.namaBeasiswa = 'Nama maksimal 140 karakter.';
    if (!data.nominal || !Number.isSafeInteger(nominal) || nominal < 1) {
      errors.nominal = 'Nominal harus berupa angka bulat lebih dari 0.';
    }
    if (!validLevels.includes(data.jenjang)) errors.jenjang = 'Pilih jenjang yang tersedia.';
    if (!data.batasPendaftaran || Number.isNaN(Date.parse(data.batasPendaftaran))) {
      errors.batasPendaftaran = 'Tanggal batas pendaftaran wajib diisi.';
    }
    if (!form.relation.organizerId || !organizers.some((item) => item._id === form.relation.organizerId)) {
      errors.organizerId = 'Pilih penyelenggara yang tersedia.';
    }

    return errors;
  }

  function submit(event) {
    event.preventDefault();
    const errors = validateForm();
    setFieldErrors(errors);
    if (Object.values(errors).some(Boolean)) return;

    const organizer = organizers.find((item) => item._id === form.relation.organizerId);
    onSave({
      namaBeasiswa: data.namaBeasiswa.trim(),
      penyelenggara: organizer.namaOrganisasi,
      nominal: Number(data.nominal),
      jenjang: data.jenjang,
      batasPendaftaran: data.batasPendaftaran,
      persyaratan: data.persyaratanText
        .split('\n')
        .map((item) => item.trim())
        .filter(Boolean),
      organizer: organizer._id,
    });
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="editor-dialog" role="dialog" aria-modal="true" aria-labelledby="editor-title">
        <header className="editor-heading">
          <div>
            <p className="eyebrow">PENGELOLAAN DATA</p>
            <h2 id="editor-title">{scholarship ? 'Ubah beasiswa' : 'Tambah beasiswa'}</h2>
          </div>
          <button className="icon-button" onClick={onClose} type="button" aria-label="Tutup form">×</button>
        </header>

        {submissionError && <p className="form-error" role="alert">{submissionError}</p>}

        <form className="editor-form" noValidate onSubmit={submit}>
          <label className="editor-field editor-wide">
            <span>Nama beasiswa</span>
            <input
              aria-invalid={Boolean(fieldErrors.namaBeasiswa)}
              aria-describedby={fieldErrors.namaBeasiswa ? 'scholarship-name-error' : undefined}
              maxLength={140}
              name="namaBeasiswa"
              onChange={updateField}
              required
              value={data.namaBeasiswa}
            />
            {fieldErrors.namaBeasiswa && <small className="field-error" id="scholarship-name-error">{fieldErrors.namaBeasiswa}</small>}
          </label>
          <label className="editor-field">
            <span>Penyelenggara</span>
            <select
              aria-invalid={Boolean(fieldErrors.organizerId)}
              aria-describedby={fieldErrors.organizerId ? 'organizer-error' : undefined}
              name="organizerId"
              onChange={updateField}
              required
              value={form.relation.organizerId}
            >
              <option value="" disabled>Pilih penyelenggara</option>
              {organizers.map((organizer) => (
                <option key={organizer._id} value={organizer._id}>{organizer.namaOrganisasi}</option>
              ))}
            </select>
            {fieldErrors.organizerId && <small className="field-error" id="organizer-error">{fieldErrors.organizerId}</small>}
          </label>
          <label className="editor-field">
            <span>Jenjang</span>
            <select
              aria-invalid={Boolean(fieldErrors.jenjang)}
              aria-describedby={fieldErrors.jenjang ? 'level-error' : undefined}
              name="jenjang"
              onChange={updateField}
              required
              value={data.jenjang}
            >
              <option value="D3">D3</option>
              <option value="S1">S1</option>
              <option value="S2">S2</option>
              <option value="S3">S3</option>
            </select>
            {fieldErrors.jenjang && <small className="field-error" id="level-error">{fieldErrors.jenjang}</small>}
          </label>
          <label className="editor-field">
            <span>Nominal bantuan <small>(Rp)</small></span>
            <input
              aria-invalid={Boolean(fieldErrors.nominal)}
              aria-describedby={fieldErrors.nominal ? 'nominal-error' : undefined}
              inputMode="numeric"
              name="nominal"
              onChange={updateNominal}
              placeholder="mis. 1.000.000"
              required
              type="text"
              value={data.nominal ? new Intl.NumberFormat('id-ID').format(Number(data.nominal)) : ''}
            />
            {fieldErrors.nominal && <small className="field-error" id="nominal-error">{fieldErrors.nominal}</small>}
          </label>
          <label className="editor-field">
            <span>Batas pendaftaran</span>
            <input
              aria-invalid={Boolean(fieldErrors.batasPendaftaran)}
              aria-describedby={fieldErrors.batasPendaftaran ? 'deadline-error' : undefined}
              name="batasPendaftaran"
              onChange={updateField}
              required
              type="date"
              value={data.batasPendaftaran}
            />
            {fieldErrors.batasPendaftaran && <small className="field-error" id="deadline-error">{fieldErrors.batasPendaftaran}</small>}
          </label>
          <label className="editor-field editor-wide">
            <span>Persyaratan <small>(satu per baris)</small></span>
            <textarea name="persyaratanText" onChange={updateField} rows={4} value={data.persyaratanText} />
          </label>
          <footer className="editor-actions editor-wide">
            <button className="secondary-button" onClick={onClose} type="button">Batal</button>
            <button className="primary-button" disabled={busy || organizers.length === 0} type="submit">
              {busy ? 'Menyimpan…' : scholarship ? 'Simpan perubahan' : 'Tambah beasiswa'}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}

export default ScholarshipForm;
