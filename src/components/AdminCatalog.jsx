import React, { useState } from 'react';
import { useSiteContent, IMAGE_SLOTS } from '../context/ContentContext';
import { rupiah } from '../data/products';
import { uploadImage } from '../utils/uploadImage';

const CATS = [
  ['ppt', 'TEMPLATE PPT'],
  ['sosmed', 'DESAIN SOSMED'],
  ['web', 'TEMPLATE WEB'],
  ['uikit', 'UI KIT'],
  ['ebook', 'E-BOOK'],
];

const slugify = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

const EMPTY = {
  id: '', title: '', desc: '', cat: 'ppt', price: 0, format: '', tag: '', mock: 'deck',
  includes: [], images: [], isNew: true, featured: false,
};

function ImagePicker({ onPicked, label = 'Upload foto', multiple = false, notify }) {
  const [busy, setBusy] = useState(false);
  return (
    <label className={`studio-btn-secondary cms-upload${busy ? ' is-busy' : ''}`}>
      {busy ? 'Mengunggah…' : label}
      <input
        type="file"
        accept="image/*"
        multiple={multiple}
        hidden
        disabled={busy}
        onChange={async (e) => {
          const files = [...e.target.files];
          e.target.value = '';
          if (!files.length) return;
          setBusy(true);
          try {
            const urls = [];
            for (const f of files) urls.push(await uploadImage(f));
            onPicked(urls);
          } catch (err) {
            notify('error', err.message || 'Upload gagal.');
          } finally {
            setBusy(false);
          }
        }}
      />
    </label>
  );
}

function ProductForm({ initial, isNew, existingIds, onCancel, onSubmit, notify }) {
  const [d, setD] = useState({ ...EMPTY, ...initial, includesText: (initial.includes || []).join('\n') });
  const set = (k) => (e) => setD({ ...d, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const move = (i, dir) => {
    const imgs = [...d.images];
    const j = i + dir;
    if (j < 0 || j >= imgs.length) return;
    [imgs[i], imgs[j]] = [imgs[j], imgs[i]];
    setD({ ...d, images: imgs });
  };

  const submit = (e) => {
    e.preventDefault();
    const id = isNew ? slugify(d.id || d.title) : d.id;
    if (!id) return notify('error', 'Judul wajib diisi.');
    if (isNew && existingIds.includes(id)) return notify('error', `Slug "${id}" sudah dipakai produk lain.`);
    const price = Math.max(0, parseInt(String(d.price).replace(/\D/g, ''), 10) || 0);
    const { includesText, ...rest } = d;
    onSubmit({
      ...rest,
      id,
      price,
      catLabel: CATS.find(([c]) => c === d.cat)?.[1] || d.cat.toUpperCase(),
      includes: includesText.split('\n').map((s) => s.trim()).filter(Boolean),
      tag: d.tag || d.format,
    });
  };

  return (
    <div className="admin-modal-backdrop" onClick={onCancel}>
      <div className="admin-modal-box" style={{ maxWidth: '720px' }} onClick={(e) => e.stopPropagation()}>
        <div className="admin-modal-header">
          <h3>{isNew ? 'Tambah Produk Baru' : `Edit: ${initial.title}`}</h3>
          <button type="button" className="modal-close-btn" onClick={onCancel} aria-label="Tutup">✕</button>
        </div>
        <form onSubmit={submit} className="admin-modal-form">
          <div className="admin-form-grid">
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label htmlFor="cms-p-title">Nama produk</label>
              <input id="cms-p-title" className="studio-input" value={d.title} onChange={set('title')} required />
            </div>
            {isNew && (
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label htmlFor="cms-p-slug">Slug URL (opsional)</label>
                <input id="cms-p-slug" className="studio-input" value={d.id} onChange={set('id')} placeholder={slugify(d.title) || 'otomatis-dari-judul'} />
              </div>
            )}
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label htmlFor="cms-p-desc">Deskripsi singkat</label>
              <textarea id="cms-p-desc" rows="2" className="studio-textarea" value={d.desc} onChange={set('desc')} required />
            </div>
            <div className="form-group">
              <label htmlFor="cms-p-cat">Kategori</label>
              <select id="cms-p-cat" className="studio-input" value={d.cat} onChange={set('cat')}>
                {CATS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="cms-p-price">Harga (Rp)</label>
              <input id="cms-p-price" inputMode="numeric" className="studio-input" value={d.price} onChange={set('price')} required />
            </div>
            <div className="form-group">
              <label htmlFor="cms-p-format">Format</label>
              <input id="cms-p-format" className="studio-input" value={d.format} onChange={set('format')} placeholder="PPTX • 12 SLIDE" />
            </div>
            <div className="form-group">
              <label htmlFor="cms-p-tag">Label kecil di kartu</label>
              <input id="cms-p-tag" className="studio-input" value={d.tag} onChange={set('tag')} placeholder="PPTX // V1" />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label htmlFor="cms-p-inc">Isi paket (satu per baris)</label>
              <textarea id="cms-p-inc" rows="4" className="studio-textarea" value={d.includesText} onChange={set('includesText')} />
            </div>
            <div className="form-group cms-checks" style={{ gridColumn: '1 / -1' }}>
              <label><input type="checkbox" checked={!!d.isNew} onChange={set('isNew')} /> Tandai "BARU"</label>
              <label><input type="checkbox" checked={!!d.featured} onChange={set('featured')} /> Unggulan</label>
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label>Foto produk (foto pertama = cover)</label>
              <div className="cms-thumbs">
                {d.images.map((src, i) => (
                  <figure key={src.slice(-40) + i} className="cms-thumb">
                    <img src={src} alt={`Foto ${i + 1}`} />
                    <figcaption>
                      <button type="button" onClick={() => move(i, -1)} aria-label="Geser kiri">←</button>
                      <button type="button" onClick={() => move(i, 1)} aria-label="Geser kanan">→</button>
                      <button type="button" onClick={() => setD({ ...d, images: d.images.filter((_, k) => k !== i) })} aria-label="Hapus foto">✕</button>
                    </figcaption>
                  </figure>
                ))}
                <ImagePicker multiple label="+ Tambah foto" notify={notify} onPicked={(urls) => setD((cur) => ({ ...cur, images: [...cur.images, ...urls] }))} />
              </div>
              {!d.images.length && initial.deck && <small className="cms-note">Belum ada foto — kartu pakai render slide bawaan.</small>}
            </div>
          </div>
          <div className="admin-modal-actions">
            <button type="button" className="studio-btn-secondary" onClick={onCancel}>Batal</button>
            <button type="submit" className="studio-btn-primary">{isNew ? 'Tambahkan' : 'Simpan perubahan'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function CatalogAdmin({ notify }) {
  const { products, saveProducts, defaultProducts } = useSiteContent();
  const [editing, setEditing] = useState(null); // { item, isNew }
  const [saving, setSaving] = useState(false);

  const commit = async (items, msg) => {
    setSaving(true);
    try {
      await saveProducts(items);
      notify('success', msg);
    } catch (err) {
      notify('error', `Gagal menyimpan: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-panel-card">
      <div className="panel-header-with-action">
        <div>
          <h3>Katalog Produk Digital ({products.length})</h3>
          <p>Tambah, edit, atau hapus produk di halaman Produk Digital. Perubahan langsung tersimpan.</p>
        </div>
        <div className="header-action-buttons">
          <button type="button" className="studio-btn-primary" onClick={() => setEditing({ item: EMPTY, isNew: true })} disabled={saving}>
            + Tambah Produk
          </button>
        </div>
      </div>

      <div className="cms-list">
        {products.map((p, idx) => (
          <div key={p.id} className="cms-row">
            <div className="cms-row__img">
              {p.images?.[0] ? <img src={p.images[0]} alt="" /> : p.deck ? <img src={`/decks/${p.deck}/01-thumb.webp`} alt="" /> : <span>{p.catLabel}</span>}
            </div>
            <div className="cms-row__info">
              <strong>{p.title}</strong>
              <span>{p.catLabel} · {rupiah(p.price)} · {p.images?.length || 0} foto</span>
            </div>
            <div className="cms-row__act">
              <a className="btn-edit" href={`/produk-digital/${p.id}`} target="_blank" rel="noreferrer">Lihat</a>
              <button type="button" className="btn-edit" onClick={() => setEditing({ item: p, isNew: false })}>Edit</button>
              <button
                type="button"
                className="btn-delete"
                disabled={saving}
                onClick={() => window.confirm(`Hapus "${p.title}" dari katalog?`) && commit(products.filter((_, k) => k !== idx), 'Produk dihapus.')}
              >
                Hapus
              </button>
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        className="studio-btn-secondary"
        style={{ marginTop: 16 }}
        onClick={() => window.confirm('Kembalikan katalog ke daftar bawaan? Produk & foto yang ditambah akan hilang.') && commit(defaultProducts, 'Katalog dikembalikan ke bawaan.')}
      >
        Reset katalog ke bawaan
      </button>

      {editing && (
        <ProductForm
          initial={editing.item}
          isNew={editing.isNew}
          existingIds={products.map((p) => p.id)}
          notify={notify}
          onCancel={() => setEditing(null)}
          onSubmit={(item) => {
            const next = editing.isNew
              ? [{ ...item, order: Math.max(0, ...products.map((p) => p.order || 0)) + 1 }, ...products]
              : products.map((p) => (p.id === item.id ? item : p));
            setEditing(null);
            commit(next, editing.isNew ? 'Produk ditambahkan.' : 'Produk diperbarui.');
          }}
        />
      )}
    </div>
  );
}

export function MediaAdmin({ notify }) {
  const { siteImages, siteImage, saveSiteImages } = useSiteContent();

  const update = async (key, url) => {
    const next = { ...siteImages };
    if (url) next[key] = url;
    else delete next[key];
    try {
      await saveSiteImages(next);
      notify('success', url ? 'Foto diganti.' : 'Kembali ke foto bawaan.');
    } catch (err) {
      notify('error', `Gagal menyimpan: ${err.message}`);
    }
  };

  return (
    <div className="admin-panel-card">
      <div className="panel-header">
        <h3>Foto &amp; Aset Website</h3>
        <p>Ganti gambar yang tampil di Beranda. Foto otomatis dikecilkan ke WebP sebelum disimpan.</p>
      </div>
      <div className="cms-slots">
        {IMAGE_SLOTS.map((slot) => (
          <div key={slot.key} className="cms-slot">
            <img src={siteImage(slot.key)} alt="" />
            <strong>{slot.label}</strong>
            <span className="cms-note">{slot.hint}{siteImages[slot.key] ? ' · sudah diganti' : ' · foto bawaan'}</span>
            <div className="cms-row__act">
              <ImagePicker label="Ganti foto" notify={notify} onPicked={([url]) => update(slot.key, url)} />
              {siteImages[slot.key] && (
                <button type="button" className="btn-delete" onClick={() => update(slot.key, null)}>Pakai bawaan</button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
