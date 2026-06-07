"use strict";

/* eslint-disable */
// Key for local storage
var STORAGE_KEY = 'employee_attendance_data'; // Helper to get all attendance records

function getAttendanceRecords() {
  var data = localStorage.getItem(STORAGE_KEY);

  if (!data) {
    // Generate some mock data so the dashboard is not blank initially
    var mockData = [{
      id: '1',
      nama: 'Ahmad Faisal',
      alamat: 'Jl. Merdeka No. 12, Jakarta',
      jenis_kelamin: 'Laki-laki',
      tanggal: '2026-06-01',
      jam_masuk: '08:00',
      jam_keluar: '17:00'
    }, {
      id: '2',
      nama: 'Siti Rahmawati',
      alamat: 'Gg. Kelinci No. 4, Bandung',
      jenis_kelamin: 'Perempuan',
      tanggal: '2026-06-01',
      jam_masuk: '08:15',
      jam_keluar: '17:05'
    }, {
      id: '3',
      nama: 'Budi Santoso',
      alamat: 'Perum Fajar Indah No. 8, Solo',
      jenis_kelamin: 'Laki-laki',
      tanggal: '2026-06-02',
      jam_masuk: '07:55',
      jam_keluar: '16:55'
    }, {
      id: '4',
      nama: 'Dewi Lestari',
      alamat: 'Jl. Mawar No. 45, Surabaya',
      jenis_kelamin: 'Perempuan',
      tanggal: '2026-06-02',
      jam_masuk: '08:30',
      jam_keluar: '17:15'
    }, {
      id: '5',
      nama: 'Eko Wijaya',
      alamat: 'Jl. Anggrek C4, Semarang',
      jenis_kelamin: 'Laki-laki',
      tanggal: '2026-06-03',
      jam_masuk: '08:05',
      jam_keluar: '17:00'
    }, {
      id: '6',
      nama: 'Fitri Handayani',
      alamat: 'Jl. Sudirman No. 90, Palembang',
      jenis_kelamin: 'Perempuan',
      tanggal: '2026-06-03',
      jam_masuk: '07:45',
      jam_keluar: '16:45'
    }, {
      id: '7',
      nama: 'Giri Pratama',
      alamat: 'Perum Graha Indah No. 2, Yogyakarta',
      jenis_kelamin: 'Laki-laki',
      tanggal: '2026-06-04',
      jam_masuk: '08:00',
      jam_keluar: '17:00'
    }];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(mockData));
    return mockData;
  }

  return JSON.parse(data);
} // Helper to save a single record (New or Edit)


function saveAttendanceRecord(record) {
  var records = getAttendanceRecords();

  if (record.id) {
    // Edit
    var index = records.findIndex(function (r) {
      return r.id === record.id;
    });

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
} // Helper to delete a record


function deleteAttendanceRecord(id) {
  var records = getAttendanceRecords();
  records = records.filter(function (r) {
    return r.id !== id;
  });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
} // Parse hours and minutes to compare times


function compareTimes(time1, time2) {
  var _time1$split$map = time1.split(':').map(Number),
      h1 = _time1$split$map[0],
      m1 = _time1$split$map[1];

  var _time2$split$map = time2.split(':').map(Number),
      h2 = _time2$split$map[0],
      m2 = _time2$split$map[1];

  return h1 * 60 + m1 - (h2 * 60 + m2);
} // Show notification alerts


function showNotification(title, text, type) {
  if (type === void 0) {
    type = 'success';
  }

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
    alert(title + ": " + text);
  }
} // --- STATE FOR LIST PAGE ---


var listState = {
  records: [],
  filteredRecords: [],
  currentPage: 1,
  pageSize: 5,
  sortBy: 'nama',
  sortOrder: 'asc',
  searchQuery: ''
}; // Apply filters (search, sort) and render

function applyFiltersAndRender() {
  var data = [].concat(listState.records); // 1. Search Query

  if (listState.searchQuery) {
    var q = listState.searchQuery.toLowerCase();
    data = data.filter(function (r) {
      return r.nama.toLowerCase().includes(q) || r.alamat.toLowerCase().includes(q);
    });
  } // 2. Sorting


  data.sort(function (a, b) {
    var comparison = 0;
    var key = listState.sortBy;

    if (key === 'nama' || key === 'alamat' || key === 'jenis_kelamin') {
      comparison = a[key].localeCompare(b[key]);
    } else if (key === 'tanggal') {
      comparison = new Date(a.tanggal) - new Date(b.tanggal);
    } else if (key === 'jam_masuk' || key === 'jam_keluar') {
      comparison = compareTimes(a[key], b[key]);
    }

    return listState.sortOrder === 'asc' ? comparison : -comparison;
  });
  listState.filteredRecords = data; // Adjust current page if out of bounds

  var totalPages = Math.ceil(data.length / listState.pageSize);

  if (listState.currentPage > totalPages && totalPages > 0) {
    listState.currentPage = totalPages;
  } // Update total records info on the page


  $('#total-records-info').text(data.length);
  renderTable();
  renderPagination(totalPages);
} // Render Table Body


function renderTable() {
  var tbody = $('#attendance-table-body');
  if (!tbody.length) return; // Not on list page

  tbody.empty();
  var startIdx = (listState.currentPage - 1) * listState.pageSize;
  var endIdx = startIdx + listState.pageSize;
  var pageItems = listState.filteredRecords.slice(startIdx, endIdx);

  if (pageItems.length === 0) {
    tbody.append("\n      <tr>\n        <td colspan=\"8\" class=\"text-center text-muted\">Tidak ada data absensi ditemukan</td>\n      </tr>\n    ");
    return;
  }

  pageItems.forEach(function (r, idx) {
    // Calculate total hours worked
    var durationText = '-';

    if (r.jam_masuk && r.jam_keluar) {
      var diffMinutes = compareTimes(r.jam_keluar, r.jam_masuk);

      if (diffMinutes > 0) {
        var hrs = Math.floor(diffMinutes / 60);
        var mins = diffMinutes % 60;
        durationText = hrs + " jam " + mins + " menit";
      }
    }

    tbody.append("\n      <tr>\n        <td>" + (startIdx + idx + 1) + "</td>\n        <td><strong>" + escapeHtml(r.nama) + "</strong></td>\n        <td>" + escapeHtml(r.alamat) + "</td>\n        <td>\n          <span class=\"badge " + (r.jenis_kelamin === 'Laki-laki' ? 'badge-info' : 'badge-danger') + "\">\n            " + r.jenis_kelamin + "\n          </span>\n        </td>\n        <td>" + formatIndonesianDate(r.tanggal) + "</td>\n        <td><span class=\"text-success\"><i class=\"fa fa-sign-in\"></i> " + r.jam_masuk + "</span></td>\n        <td><span class=\"text-danger\"><i class=\"fa fa-sign-out\"></i> " + (r.jam_keluar || '-') + "</span></td>\n        <td>\n          <button class=\"btn btn-sm btn-primary edit-btn\" data-id=\"" + r.id + "\">\n            <i class=\"fa fa-edit\"></i> Edit\n          </button>\n          <button class=\"btn btn-sm btn-danger delete-btn\" data-id=\"" + r.id + "\">\n            <i class=\"fa fa-trash\"></i> Hapus\n          </button>\n        </td>\n      </tr>\n    ");
  });
} // Render Pagination Buttons


function renderPagination(totalPages) {
  var container = $('#pagination-container');
  if (!container.length) return;
  container.empty();
  if (totalPages <= 1) return; // Previous Page Button

  container.append("\n    <li class=\"page-item " + (listState.currentPage === 1 ? 'disabled' : '') + "\">\n      <a class=\"page-link\" href=\"#\" data-page=\"" + (listState.currentPage - 1) + "\">Previous</a>\n    </li>\n  "); // Page numbers

  for (var i = 1; i <= totalPages; i++) {
    container.append("\n      <li class=\"page-item " + (listState.currentPage === i ? 'active' : '') + "\">\n        <a class=\"page-link\" href=\"#\" data-page=\"" + i + "\">" + i + "</a>\n      </li>\n    ");
  } // Next Page Button


  container.append("\n    <li class=\"page-item " + (listState.currentPage === totalPages ? 'disabled' : '') + "\">\n      <a class=\"page-link\" href=\"#\" data-page=\"" + (listState.currentPage + 1) + "\">Next</a>\n    </li>\n  ");
} // HTML Escaping helper to prevent XSS


function escapeHtml(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
} // Formatter to print dates nicely


function formatIndonesianDate(dateStr) {
  if (!dateStr) return '';
  var date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;
  var options = {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  };
  return date.toLocaleDateString('id-ID', options);
} // --- INITIALIZE VIEWS ---


$(document).ready(function () {
  // 1. PAGE: List Data Absensi
  if ($('#attendance-table-body').length) {
    listState.records = getAttendanceRecords();
    applyFiltersAndRender(); // Event Handlers for Pagination

    $(document).on('click', '.page-link', function (e) {
      e.preventDefault();
      var targetPage = parseInt($(this).attr('data-page'));
      var totalPages = Math.ceil(listState.filteredRecords.length / listState.pageSize);

      if (targetPage >= 1 && targetPage <= totalPages) {
        listState.currentPage = targetPage;
        renderTable();
        renderPagination(totalPages);
      }
    }); // Sort Handler

    $('#sort-select').on('change', function () {
      var val = $(this).val();

      var _val$split = val.split('-'),
          field = _val$split[0],
          order = _val$split[1];

      listState.sortBy = field;
      listState.sortOrder = order || 'asc';
      applyFiltersAndRender();
    }); // Page Size Handler

    $('#page-size-select').on('change', function () {
      listState.pageSize = parseInt($(this).val());
      listState.currentPage = 1; // reset to first page

      applyFiltersAndRender();
    }); // Search Handler

    $('#search-input').on('input', function () {
      listState.searchQuery = $(this).val();
      listState.currentPage = 1; // reset to first page

      applyFiltersAndRender();
    }); // Delete Button Click

    $(document).on('click', '.delete-btn', function () {
      var id = $(this).attr('data-id');
      var records = getAttendanceRecords();
      var record = records.find(function (r) {
        return r.id === id;
      });

      if (confirm("Apakah Anda yakin ingin menghapus data absensi untuk \"" + record.nama + "\"?")) {
        deleteAttendanceRecord(id);
        listState.records = getAttendanceRecords();
        applyFiltersAndRender();
        showNotification('Berhasil', 'Data absensi karyawan berhasil dihapus.', 'success');
      }
    }); // Edit Button Click (Open Modal)

    $(document).on('click', '.edit-btn', function () {
      var id = $(this).attr('data-id');
      var record = listState.records.find(function (r) {
        return r.id === id;
      });

      if (record) {
        $('#edit-id').val(record.id);
        $('#edit-nama').val(record.nama);
        $('#edit-alamat').val(record.alamat);
        $("input[name=\"edit-jenis_kelamin\"][value=\"" + record.jenis_kelamin + "\"]").prop('checked', true);
        $('#edit-tanggal').val(record.tanggal);
        $('#edit-jam_masuk').val(record.jam_masuk);
        $('#edit-jam_keluar').val(record.jam_keluar);
        $('#editModal').modal('show');
      }
    }); // Save Edit Form

    $('#edit-form').on('submit', function (e) {
      e.preventDefault();
      var id = $('#edit-id').val();
      var nama = $('#edit-nama').val().trim();
      var alamat = $('#edit-alamat').val().trim();
      var jenis_kelamin = $('input[name="edit-jenis_kelamin"]:checked').val();
      var tanggal = $('#edit-tanggal').val();
      var jam_masuk = $('#edit-jam_masuk').val();
      var jam_keluar = $('#edit-jam_keluar').val(); // Validation

      if (!nama || !alamat || !jenis_kelamin || !tanggal || !jam_masuk) {
        showNotification('Error', 'Semua kolom wajib diisi (kecuali Jam Keluar jika belum pulang).', 'error');
        return;
      }

      if (jam_keluar && compareTimes(jam_keluar, jam_masuk) < 0) {
        showNotification('Validasi Gagal', 'Jam Keluar tidak boleh mendahului Jam Masuk.', 'error');
        return;
      }

      saveAttendanceRecord({
        id: id,
        nama: nama,
        alamat: alamat,
        jenis_kelamin: jenis_kelamin,
        tanggal: tanggal,
        jam_masuk: jam_masuk,
        jam_keluar: jam_keluar
      });
      $('#editModal').modal('hide');
      listState.records = getAttendanceRecords();
      applyFiltersAndRender();
      showNotification('Berhasil', 'Data absensi berhasil diperbarui.', 'success');
    });
  } // 2. PAGE: Input Data Absensi


  if ($('#input-absensi-form').length) {
    // Set default date input value to today
    var today = new Date().toISOString().split('T')[0];
    $('#input-tanggal').val(today); // Form Submission

    $('#input-absensi-form').on('submit', function (e) {
      e.preventDefault();
      var nama = $('#input-nama').val().trim();
      var alamat = $('#input-alamat').val().trim();
      var jenis_kelamin = $('input[name="input-jenis_kelamin"]:checked').val();
      var tanggal = $('#input-tanggal').val();
      var jam_masuk = $('#input-jam_masuk').val();
      var jam_keluar = $('#input-jam_keluar').val(); // Form Validation

      if (!nama || !alamat || !jenis_kelamin || !tanggal || !jam_masuk) {
        showNotification('Input Gagal', 'Harap isi semua kolom wajib!', 'error');
        return;
      }

      if (jam_keluar && compareTimes(jam_keluar, jam_masuk) < 0) {
        showNotification('Validasi Gagal', 'Jam Keluar tidak boleh mendahului Jam Masuk.', 'error');
        return;
      } // Save Data


      saveAttendanceRecord({
        nama: nama,
        alamat: alamat,
        jenis_kelamin: jenis_kelamin,
        tanggal: tanggal,
        jam_masuk: jam_masuk,
        jam_keluar: jam_keluar
      }); // Reset Form

      $('#input-absensi-form')[0].reset();
      $('#input-tanggal').val(today); // Re-set today

      showNotification('Berhasil', 'Data absensi berhasil disimpan.', 'success');
    });
  }
});
//# sourceMappingURL=absensi.js.map