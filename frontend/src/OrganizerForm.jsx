import { useState } from 'react';

function OrganizerForm({ organizer, busy, error, onClose, onSave }) {
  const [form, setForm] = useState({
    namaOrganisasi: organizer?.namaOrganisasi || '',
    jenisOrganisasi: organizer?.jenisOrganisasi || '',
    alamat: organizer?.alamat || '',
  });
  const [fieldErrors, setFieldErrors] = useState({});

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: '' }));
  }

  function validateForm() {
    const errors = {};
    const limits = { namaOrganisasi: 140, jenisOrganisasi: 100, alamat: 200 };
    Object.entries(limits).forEach(([field, maxLength]) => {
      if (!form[field].trim()) errors[field] = 'Bagian ini wajib diisi.';
      else if (form[field].trim().length > maxLength) {
        errors[field] = `Maksimal ${maxLength} karakter.`;
      }
    });
    return errors;
  }

  function submit(event) {
    event.preventDefault();
    const errors = validateForm();
    setFieldErrors(errors);
    if (Object.values(errors).some(Boolean)) return;
    onSave(Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value.trim()])));
  }

  const fields = [
    { name: 'namaOrganisasi', label: 'Nama organisasi', maxLength: 140 },
    { name: 'jenisOrganisasi', label: 'Jenis organisasi', maxLength: 100 },
    { name: 'alamat', label: 'Alamat', maxLength: 200 },
  ];

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="editor-dialog" role="dialog" aria-modal="true" aria-labelledby="organizer-editor-title">
        <header className="editor-heading">
          <div>
            <p className="eyebrow">PENGELOLAAN DATA</p>
            <h2 id="organizer-editor-title">{organizer ? 'Ubah penyelenggara' : 'Tambah penyelenggara'}</h2>
          </div>
          <button className="icon-button" onClick={onClose} type="button" aria-label="Tutup form">×</button>
        </header>

        {error && <p className="form-error" role="alert">{error}</p>}

        <form className="editor-form" noValidate onSubmit={submit}>
          {fields.map((field) => (
            <label className="editor-field editor-wide" key={field.name}>
              <span>{field.label}</span>
              <input
                aria-invalid={Boolean(fieldErrors[field.name])}
                aria-describedby={fieldErrors[field.name] ? `${field.name}-error` : undefined}
                maxLength={field.maxLength}
                name={field.name}
                onChange={updateField}
                required
                value={form[field.name]}
              />
              {fieldErrors[field.name] && (
                <small className="field-error" id={`${field.name}-error`}>{fieldErrors[field.name]}</small>
              )}
            </label>
          ))}
          <footer className="editor-actions editor-wide">
            <button className="secondary-button" onClick={onClose} type="button">Batal</button>
            <button className="primary-button" disabled={busy} type="submit">
              {busy ? 'Menyimpan…' : organizer ? 'Simpan perubahan' : 'Tambah penyelenggara'}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}

export default OrganizerForm;
