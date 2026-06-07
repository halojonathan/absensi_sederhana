/* eslint-disable */
// Key for local storage
const STORAGE_KEY = 'employee_attendance_data'

// Helper to get all attendance records
function getAttendanceRecords() {
  const data = localStorage.getItem(STORAGE_KEY);
  if (!data) {
    // Generate some mock data so the dashboard is not blank initially
    const mockData = [
      {
        id: '1',
        nama: 'Ahmad Faisal',
        alamat: 'Jl. Merdeka No. 12, Jakarta',
        jenis_kelamin: 'Laki-laki',
        tanggal: '2026-06-01',
        jam_masuk: '08:00',
        jam_keluar: '17:00'
      },
      {
        id: '2',
        nama: 'Siti Rahmawati',
        alamat: 'Gg. Kelinci No. 4, Bandung',
        jenis_kelamin: 'Perempuan',
        tanggal: '2026-06-01',
        jam_masuk: '08:15',
        jam_keluar: '17:05'
      },
      {
        id: '3',
        nama: 'Budi Santoso',
        alamat: 'Perum Fajar Indah No. 8, Solo',
        jenis_kelamin: 'Laki-laki',
        tanggal: '2026-06-02',
        jam_masuk: '07:55',
        jam_keluar: '16:55'
      },
      {
        id: '4',
        nama: 'Dewi Lestari',
        alamat: 'Jl. Mawar No. 45, Surabaya',
        jenis_kelamin: 'Perempuan',
        tanggal: '2026-06-02',
        jam_masuk: '08:30',
        jam_keluar: '17:15'
      },
      {
        id: '5',
        nama: 'Eko Wijaya',
        alamat: 'Jl. Anggrek C4, Semarang',
        jenis_kelamin: 'Laki-laki',
        tanggal: '2026-06-03',
        jam_masuk: '08:05',
        jam_keluar: '17:00'
      },
      {
        id: '6',
        nama: 'Fitri Handayani',
        alamat: 'Jl. Sudirman No. 90, Palembang',
        jenis_kelamin: 'Perempuan',
        tanggal: '2026-06-03',
        jam_masuk: '07:45',
        jam_keluar: '16:45'
      },
      {
        id: '7',
        nama: 'Giri Pratama',
        alamat: 'Perum Graha Indah No. 2, Yogyakarta',
        jenis_kelamin: 'Laki-laki',
        tanggal: '2026-06-04',
        jam_masuk: '08:00',
        jam_keluar: '17:00'
      }
    ];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(mockData));
    return mockData;
  }
  return JSON.parse(data);
}

// Helper to save a single record (New or Edit)
function saveAttendanceRecord(record) {
  const records = getAttendanceRecords();
  if (record.id) {
    // Edit
    const index = records.findIndex(r => r.id === record.id);
    if (index !== -1) {
      records[index] = record;
    }
  } else {
    // New
    record.id = Date.now().toString();
    records.push(record);
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  return record;
}

// Helper to delete a record
function deleteAttendanceRecord(id) {
  let records = getAttendanceRecords();
  records = records.filter(r => r.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

// Parse hours and minutes to compare times
function compareTimes(time1, time2) {
  const [h1, m1] = time1.split(':').map(Number);
  const [h2, m2] = time2.split(':').map(Number);
  return (h1 * 60 + m1) - (h2 * 60 + m2);
}

// Show notification alerts
function showNotification(title, text, type = 'success') {
  if (typeof PNotify !== 'undefined') {
    new PNotify({
      title: title,
      text: text,
      type: type,
      delay: 3000,
      modules: {
        Buttons: {
          closer: true,
          sticker: false
        }
      }
    });
  } else {
    alert(`${title}: ${text}`);
  }
}

// --- STATE FOR LIST PAGE ---
let listState = {
  records: [],
  filteredRecords: [],
  currentPage: 1,
  pageSize: 5,
  sortBy: 'nama',
  sortOrder: 'asc',
  searchQuery: ''
};

// Apply filters (search, sort) and render
function applyFiltersAndRender() {
  let data = [...listState.records];

  // 1. Search Query
  if (listState.searchQuery) {
    const q = listState.searchQuery.toLowerCase();
    data = data.filter(r => 
      r.nama.toLowerCase().includes(q) || 
      r.alamat.toLowerCase().includes(q)
    );
  }

  // 2. Sorting
  data.sort((a, b) => {
    let comparison = 0;
    const key = listState.sortBy;
    
    if (key === 'nama' || key === 'alamat' || key === 'jenis_kelamin') {
      comparison = a[key].localeCompare(b[key]);
    } else if (key === 'tanggal') {
      comparison = new Date(a.tanggal) - new Date(b.tanggal);
    } else if (key === 'jam_masuk' || key === 'jam_keluar') {
      comparison = compareTimes(a[key], b[key]);
    }

    return listState.sortOrder === 'asc' ? comparison : -comparison;
  });

  listState.filteredRecords = data;
  
  // Adjust current page if out of bounds
  const totalPages = Math.ceil(data.length / listState.pageSize);
  if (listState.currentPage > totalPages && totalPages > 0) {
    listState.currentPage = totalPages;
  }

  // Update total records info on the page
  $('#total-records-info').text(data.length)

  renderTable();
  renderPagination(totalPages);
}

// Render Table Body
function renderTable() {
  const tbody = $('#attendance-table-body');
  if (!tbody.length) return; // Not on list page

  tbody.empty();

  const startIdx = (listState.currentPage - 1) * listState.pageSize;
  const endIdx = startIdx + listState.pageSize;
  const pageItems = listState.filteredRecords.slice(startIdx, endIdx);

  if (pageItems.length === 0) {
    tbody.append(`
      <tr>
        <td colspan="8" class="text-center text-muted">Tidak ada data absensi ditemukan</td>
      </tr>
    `);
    return;
  }

  pageItems.forEach((r, idx) => {
    // Calculate total hours worked
    let durationText = '-';
    if (r.jam_masuk && r.jam_keluar) {
      const diffMinutes = compareTimes(r.jam_keluar, r.jam_masuk);
      if (diffMinutes > 0) {
        const hrs = Math.floor(diffMinutes / 60);
        const mins = diffMinutes % 60;
        durationText = `${hrs} jam ${mins} menit`;
      }
    }

    tbody.append(`
      <tr>
        <td>${startIdx + idx + 1}</td>
        <td><strong>${escapeHtml(r.nama)}</strong></td>
        <td>${escapeHtml(r.alamat)}</td>
        <td>
          <span class="badge ${r.jenis_kelamin === 'Laki-laki' ? 'badge-info' : 'badge-danger'}">
            ${r.jenis_kelamin}
          </span>
        </td>
        <td>${formatIndonesianDate(r.tanggal)}</td>
        <td><span class="text-success"><i class="fa fa-sign-in"></i> ${r.jam_masuk}</span></td>
        <td><span class="text-danger"><i class="fa fa-sign-out"></i> ${r.jam_keluar || '-'}</span></td>
        <td>
          <button class="btn btn-sm btn-primary edit-btn" data-id="${r.id}">
            <i class="fa fa-edit"></i> Edit
          </button>
          <button class="btn btn-sm btn-danger delete-btn" data-id="${r.id}">
            <i class="fa fa-trash"></i> Hapus
          </button>
        </td>
      </tr>
    `);
  });
}

// Render Pagination Buttons
function renderPagination(totalPages) {
  const container = $('#pagination-container');
  if (!container.length) return;

  container.empty();

  if (totalPages <= 1) return;

  // Previous Page Button
  container.append(`
    <li class="page-item ${listState.currentPage === 1 ? 'disabled' : ''}">
      <a class="page-link" href="#" data-page="${listState.currentPage - 1}">Previous</a>
    </li>
  `);

  // Page numbers
  for (let i = 1; i <= totalPages; i++) {
    container.append(`
      <li class="page-item ${listState.currentPage === i ? 'active' : ''}">
        <a class="page-link" href="#" data-page="${i}">${i}</a>
      </li>
    `);
  }

  // Next Page Button
  container.append(`
    <li class="page-item ${listState.currentPage === totalPages ? 'disabled' : ''}">
      <a class="page-link" href="#" data-page="${listState.currentPage + 1}">Next</a>
    </li>
  `);
}

// HTML Escaping helper to prevent XSS
function escapeHtml(str) {
  return str.replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
}

// Formatter to print dates nicely
function formatIndonesianDate(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;
  
  const options = { day: 'numeric', month: 'long', year: 'numeric' };
  return date.toLocaleDateString('id-ID', options);
}

// --- INITIALIZE VIEWS ---
$(document).ready(function() {
  
  // 1. PAGE: List Data Absensi
  if ($('#attendance-table-body').length) {
    listState.records = getAttendanceRecords();
    applyFiltersAndRender();

    // Event Handlers for Pagination
    $(document).on('click', '.page-link', function(e) {
      e.preventDefault();
      const targetPage = parseInt($(this).attr('data-page'));
      const totalPages = Math.ceil(listState.filteredRecords.length / listState.pageSize);
      
      if (targetPage >= 1 && targetPage <= totalPages) {
        listState.currentPage = targetPage;
        renderTable();
        renderPagination(totalPages);
      }
    });

    // Sort Handler
    $('#sort-select').on('change', function() {
      const val = $(this).val();
      const [field, order] = val.split('-');
      listState.sortBy = field;
      listState.sortOrder = order || 'asc';
      applyFiltersAndRender();
    });

    // Page Size Handler
    $('#page-size-select').on('change', function() {
      listState.pageSize = parseInt($(this).val());
      listState.currentPage = 1; // reset to first page
      applyFiltersAndRender();
    });

    // Search Handler
    $('#search-input').on('input', function() {
      listState.searchQuery = $(this).val();
      listState.currentPage = 1; // reset to first page
      applyFiltersAndRender();
    });

    // Delete Button Click
    $(document).on('click', '.delete-btn', function() {
      const id = $(this).attr('data-id');
      const records = getAttendanceRecords();
      const record = records.find(r => r.id === id);
      
      if (confirm(`Apakah Anda yakin ingin menghapus data absensi untuk "${record.nama}"?`)) {
        deleteAttendanceRecord(id);
        listState.records = getAttendanceRecords();
        applyFiltersAndRender();
        showNotification('Berhasil', 'Data absensi karyawan berhasil dihapus.', 'success');
      }
    });

    // Edit Button Click (Open Modal)
    $(document).on('click', '.edit-btn', function() {
      const id = $(this).attr('data-id');
      const record = listState.records.find(r => r.id === id);
      
      if (record) {
        $('#edit-id').val(record.id);
        $('#edit-nama').val(record.nama);
        $('#edit-alamat').val(record.alamat);
        $(`input[name="edit-jenis_kelamin"][value="${record.jenis_kelamin}"]`).prop('checked', true);
        $('#edit-tanggal').val(record.tanggal);
        $('#edit-jam_masuk').val(record.jam_masuk);
        $('#edit-jam_keluar').val(record.jam_keluar);
        
        $('#editModal').modal('show');
      }
    });

    // Save Edit Form
    $('#edit-form').on('submit', function(e) {
      e.preventDefault();
      
      const id = $('#edit-id').val();
      const nama = $('#edit-nama').val().trim();
      const alamat = $('#edit-alamat').val().trim();
      const jenis_kelamin = $('input[name="edit-jenis_kelamin"]:checked').val();
      const tanggal = $('#edit-tanggal').val();
      const jam_masuk = $('#edit-jam_masuk').val();
      const jam_keluar = $('#edit-jam_keluar').val();

      // Validation
      if (!nama || !alamat || !jenis_kelamin || !tanggal || !jam_masuk) {
        showNotification('Error', 'Semua kolom wajib diisi (kecuali Jam Keluar jika belum pulang).', 'error');
        return;
      }

      if (jam_keluar && compareTimes(jam_keluar, jam_masuk) < 0) {
        showNotification('Validasi Gagal', 'Jam Keluar tidak boleh mendahului Jam Masuk.', 'error');
        return;
      }

      saveAttendanceRecord({
        id,
        nama,
        alamat,
        jenis_kelamin,
        tanggal,
        jam_masuk,
        jam_keluar
      });

      $('#editModal').modal('hide');
      listState.records = getAttendanceRecords();
      applyFiltersAndRender();
      showNotification('Berhasil', 'Data absensi berhasil diperbarui.', 'success');
    });
  }

  // 2. PAGE: Input Data Absensi
  if ($('#input-absensi-form').length) {
    // Set default date input value to today
    const today = new Date().toISOString().split('T')[0];
    $('#input-tanggal').val(today);

    // Form Submission
    $('#input-absensi-form').on('submit', function(e) {
      e.preventDefault();

      const nama = $('#input-nama').val().trim();
      const alamat = $('#input-alamat').val().trim();
      const jenis_kelamin = $('input[name="input-jenis_kelamin"]:checked').val();
      const tanggal = $('#input-tanggal').val();
      const jam_masuk = $('#input-jam_masuk').val();
      const jam_keluar = $('#input-jam_keluar').val();

      // Form Validation
      if (!nama || !alamat || !jenis_kelamin || !tanggal || !jam_masuk) {
        showNotification('Input Gagal', 'Harap isi semua kolom wajib!', 'error');
        return;
      }

      if (jam_keluar && compareTimes(jam_keluar, jam_masuk) < 0) {
        showNotification('Validasi Gagal', 'Jam Keluar tidak boleh mendahului Jam Masuk.', 'error');
        return;
      }

      // Save Data
      saveAttendanceRecord({
        nama,
        alamat,
        jenis_kelamin,
        tanggal,
        jam_masuk,
        jam_keluar
      });

      // Reset Form
      $('#input-absensi-form')[0].reset();
      $('#input-tanggal').val(today); // Re-set today
      
      showNotification('Berhasil', 'Data absensi berhasil disimpan.', 'success');
    });
  }
});
