'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, Plus, Edit, Trash2, Database, LayoutTemplate, AlertTriangle } from 'lucide-react';
import { fetchAuth } from '@/lib/api/auth';
import { toast } from 'react-hot-toast';
import { DataTable, ColumnDef } from '@/components/ui/DataTable';

interface Category {
  id: string;
  nama_kategori: string;
  deskripsi: string | null;
}

function MasterDataContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<'kategori' | 'skill'>((searchParams.get('tab') as any) || 'kategori');
  
  // Category State
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const [currentPage, setCurrentPage] = useState(1);

  const updateUrlParams = (updates: Record<string, string>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, value]) => {
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    });
    router.push(`?${params.toString()}`, { scroll: false });
  };

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  const [formData, setFormData] = useState<{ id?: string, nama_kategori: string, deskripsi: string }>({ nama_kategori: '', deskripsi: '' });
  
  // Delete Confirm State
  const [confirmDelete, setConfirmDelete] = useState<{ isOpen: boolean, id: string, name: string }>({ isOpen: false, id: '', name: '' });

  const loadCategories = async () => {
    setIsLoading(true);
    try {
      const res = await fetchAuth('/api/admin/categories');
      if (!res.ok) throw new Error('Gagal memuat kategori');
      const data = await res.json();
      setCategories(Array.isArray(data) ? data : []);
    } catch (error) {
      toast.error('Gagal mengambil data kategori');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'kategori') {
      loadCategories();
    }
  }, [activeTab, searchParams]);

  const handleOpenModal = (mode: 'add' | 'edit', category?: Category) => {
    setModalMode(mode);
    if (mode === 'edit' && category) {
      setFormData({ id: category.id, nama_kategori: category.nama_kategori, deskripsi: category.deskripsi || '' });
    } else {
      setFormData({ nama_kategori: '', deskripsi: '' });
    }
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nama_kategori.trim()) return toast.error('Nama kategori harus diisi');

    const loadingToast = toast.loading(modalMode === 'add' ? 'Menyimpan...' : 'Memperbarui...');
    try {
      const url = modalMode === 'add' ? '/api/admin/categories' : `/api/admin/categories/${formData.id}`;
      const method = modalMode === 'add' ? 'POST' : 'PUT';

      const res = await fetchAuth(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nama_kategori: formData.nama_kategori, deskripsi: formData.deskripsi })
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || 'Gagal menyimpan data');
      }

      toast.success(modalMode === 'add' ? 'Kategori berhasil ditambahkan' : 'Kategori berhasil diperbarui', { id: loadingToast });
      setIsModalOpen(false);
      loadCategories();
    } catch (error: any) {
      toast.error(error.message, { id: loadingToast });
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete.id) return;
    const loadingToast = toast.loading('Menghapus...');
    try {
      const res = await fetchAuth(`/api/admin/categories/${confirmDelete.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || 'Gagal menghapus data');
      }
      toast.success('Kategori berhasil dihapus', { id: loadingToast });
      setConfirmDelete({ isOpen: false, id: '', name: '' });
      loadCategories();
    } catch (error: any) {
      toast.error(error.message, { id: loadingToast });
    }
  };

  const filteredCategories = categories.filter(c => 
    c.nama_kategori.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.deskripsi && c.deskripsi.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="space-y-5 font-sans antialiased">
      {/* Top Header Row: Title & Primary Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Master Data
            </h1>
            {!isLoading && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                {filteredCategories.length} Kategori
              </span>
            )}
          </div>
          <p className="text-slate-500 dark:text-slate-400 text-xs font-medium mt-1">
            Kelola data referensi seperti Kategori Pekerjaan.
          </p>
        </div>

        <button
          onClick={() => handleOpenModal('add')}
          className="px-4 py-2.5 bg-black hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-sm transition-all inline-flex items-center gap-2 cursor-pointer shrink-0 self-start sm:self-auto"
        >
          <Plus size={16} />
          <span>Tambah Kategori</span>
        </button>
      </div>

      {activeTab === 'kategori' && (
        <div className="space-y-4">
          {/* Filter Card Container: Tabs (Left) & Search (Right) */}
          <div className="bg-white dark:bg-slate-900 p-3.5 sm:p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs">
            <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setActiveTab('kategori');
                    updateUrlParams({ tab: 'kategori' });
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all inline-flex items-center gap-2 cursor-pointer border ${
                    activeTab === 'kategori'
                      ? 'bg-slate-900 dark:bg-slate-800 text-white border-slate-900 dark:border-slate-700 shadow-2xs'
                      : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700/80 hover:bg-slate-100'
                  }`}
                >
                  <LayoutTemplate size={14} />
                  <span>Kategori Lowongan</span>
                </button>
              </div>

              <form
                className="flex items-center gap-1.5 w-full lg:w-auto lg:min-w-[300px] xl:min-w-[360px] lg:ml-auto"
                onSubmit={(e) => {
                  e.preventDefault();
                  updateUrlParams({ search: searchQuery });
                }}
              >
                <div className="relative flex-1">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Cari kategori..."
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-400 text-slate-800 dark:text-slate-200 shadow-2xs font-medium"
                  />
                </div>
                <button
                  type="submit"
                  className="px-3.5 py-2 bg-slate-900 dark:bg-slate-800 hover:bg-black dark:hover:bg-slate-700 text-white rounded-xl text-xs font-semibold transition-colors inline-flex items-center gap-1.5 shrink-0 cursor-pointer shadow-2xs"
                >
                  <Search size={13} />
                  <span>Cari</span>
                </button>
              </form>
            </div>
          </div>

          <DataTable<Category>
            data={filteredCategories}
            keyExtractor={(cat) => cat.id}
            isLoading={isLoading}
            pageSize={10}
            currentPage={currentPage}
            onPageChange={setCurrentPage}
            emptyTitle={searchQuery ? 'Kategori Tidak Ditemukan' : 'Belum Ada Kategori'}
            emptyDescription={
              searchQuery
                ? `Tidak ada kategori yang cocok dengan "${searchQuery}".`
                : 'Belum ada data kategori pekerjaan yang terdaftar.'
            }
            columns={[
              {
                key: 'no',
                header: 'No',
                align: 'center',
                className: 'w-14 text-center text-slate-500 font-medium',
                headerClassName: 'w-14 text-center',
                render: (_, index) => (currentPage - 1) * 10 + index + 1
              },
              {
                key: 'nama_kategori',
                header: 'Nama Kategori',
                align: 'left',
                render: (cat) => (
                  <span className="font-bold text-slate-900 dark:text-white text-xs">
                    {cat.nama_kategori}
                  </span>
                )
              },
              {
                key: 'deskripsi',
                header: 'Deskripsi',
                align: 'left',
                render: (cat) => (
                  <span className="text-slate-600 dark:text-slate-400 text-xs">
                    {cat.deskripsi || '-'}
                  </span>
                )
              },
              {
                key: 'actions',
                header: 'Aksi',
                align: 'right',
                className: 'w-28 text-right',
                headerClassName: 'w-28 text-right',
                render: (cat) => (
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      onClick={() => handleOpenModal('edit', cat)}
                      title="Edit Kategori"
                      className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-black dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors border border-slate-200 dark:border-slate-700 cursor-pointer"
                    >
                      <Edit size={15} className="text-black dark:text-white" />
                    </button>
                    <button
                      onClick={() => setConfirmDelete({ isOpen: true, id: cat.id, name: cat.nama_kategori })}
                      title="Hapus Kategori"
                      className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-black dark:text-white hover:bg-rose-100 dark:hover:bg-rose-950/60 hover:text-rose-600 transition-colors border border-slate-200 dark:border-slate-700 cursor-pointer"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                )
              }
            ] satisfies ColumnDef<Category>[]}
          />
        </div>
      )}

      {/* Form Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl w-full max-w-lg overflow-hidden relative z-10 animate-in zoom-in-95 duration-200 border border-slate-200 dark:border-slate-800">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                {modalMode === 'add' ? 'Tambah Kategori' : 'Edit Kategori'}
              </h3>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Nama Kategori <span className="text-rose-500">*</span></label>
                <input 
                  type="text" 
                  required
                  value={formData.nama_kategori}
                  onChange={(e) => setFormData({...formData, nama_kategori: e.target.value})}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
                  placeholder="Misal: Software Engineering"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Deskripsi</label>
                <textarea 
                  rows={3}
                  value={formData.deskripsi}
                  onChange={(e) => setFormData({...formData, deskripsi: e.target.value})}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-slate-400 resize-none font-medium"
                  placeholder="Opsional: Penjelasan singkat mengenai kategori ini"
                />
              </div>
              <div className="pt-4 flex items-center justify-end gap-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors">
                  Batal
                </button>
                <button type="submit" className="px-4 py-2 text-xs font-bold text-white bg-black hover:bg-slate-800 rounded-xl transition-colors cursor-pointer shadow-xs">
                  Simpan Kategori
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Custom Delete Confirm Modal */}
      {confirmDelete.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setConfirmDelete({ isOpen: false, id: '', name: '' })} />
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl w-full max-w-md overflow-hidden relative z-10 animate-in zoom-in-95 duration-200 border border-slate-200 dark:border-slate-800">
            <div className="p-6">
              <div className="flex items-center justify-center w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 mb-4 mx-auto">
                <AlertTriangle className="text-black dark:text-white" size={24} />
              </div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white text-center mb-2">
                Hapus Kategori
              </h3>
              <p className="text-slate-500 dark:text-slate-400 text-xs text-center mb-6 font-medium">
                Yakin ingin menghapus kategori <span className="font-bold text-slate-800 dark:text-slate-200">"{confirmDelete.name}"</span>? 
                Data yang terhubung mungkin akan terdampak.
              </p>
              
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmDelete({ isOpen: false, id: '', name: '' })}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold text-xs hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  className="flex-1 px-4 py-2.5 rounded-xl text-white font-bold text-xs bg-rose-600 hover:bg-rose-700 transition-colors shadow-xs"
                >
                  Ya, Hapus
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default function MasterDataPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-slate-50"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div></div>}>
      <MasterDataContent />
    </Suspense>
  );
}
