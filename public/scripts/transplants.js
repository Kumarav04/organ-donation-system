let isUpdateMode = false;
let originalTransplantId = null;

async function fetchTransplants(page = 1, pageSize = 10) {
  try {
    const res = await fetch(`/transplants?page=${page}&limit=${pageSize}`);
    const { data, totalPages } = await res.json();

    const tbody = document.querySelector('#transplantTable tbody');
    tbody.innerHTML = '';
    data.forEach(t => {
      const row = tbody.insertRow();
      row.innerHTML = `
        <td>${t.transplant_id}</td>
        <td>${t.match_id}</td>
        <td>${t.hospital_id}</td>
        <td>${t.transplant_date}</td>
        <td>${t.status}</td>
        <td>
          <button onclick="prefillTransplantForm(${t.transplant_id}, ${t.match_id}, ${t.hospital_id}, '${t.transplant_date}', '${t.status}')">Update</button>
          <button onclick="deleteTransplant(${t.transplant_id})">Delete</button>
        </td>
      `;
    });

    renderPaginationControls(page, totalPages);
  } catch (err) {
    console.error('Failed to fetch transplants:', err);
  }
}

function renderPaginationControls(currentPage, totalPages) {
  const container = document.getElementById('paginationControls');
  container.innerHTML = '';

  for (let p = 1; p <= totalPages; p++) {
    const btn = document.createElement('button');
    btn.textContent = p;
    if (p === currentPage) btn.disabled = true;
    btn.addEventListener('click', () => fetchTransplants(p));
    container.appendChild(btn);
  }
}

async function recordTransplant(event) {
  event.preventDefault();

  const transplant = {
    transplant_id: originalTransplantId || null,
    match_id: document.getElementById('matchId').value,
    hospital_id: document.getElementById('hospitalId').value,
    date: document.getElementById('date').value,
    status: document.getElementById('status').value
  };

  const endpoint = isUpdateMode ? '/update-transplant' : '/record-transplant';

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(transplant)
    });

    const result = await res.json();
    document.getElementById('transplantMsg').textContent = result.success
      ? (isUpdateMode ? 'Transplant updated!' : 'Transplant recorded!')
      : 'Operation failed.';

    if (result.success) {
      fetchTransplants();
      document.getElementById('recordTransplantForm').reset();
      isUpdateMode = false;
      originalTransplantId = null;
      document.querySelector('#recordTransplantForm button').textContent = 'Record Transplant';
    }
  } catch (err) {
    document.getElementById('transplantMsg').textContent = 'Server error.';
  }
}

function prefillTransplantForm(id, matchId, hospitalId, date, status) {
  originalTransplantId = id;
  isUpdateMode = true;

  document.getElementById('matchId').value = matchId;
  document.getElementById('hospitalId').value = hospitalId;

  const parsedDate = new Date(date);
  const yyyy = parsedDate.getFullYear();
  const mm = String(parsedDate.getMonth() + 1).padStart(2, '0');
  const dd = String(parsedDate.getDate()).padStart(2, '0');
  document.getElementById('date').value = `${yyyy}-${mm}-${dd}`;

  document.getElementById('status').value = status;

  document.querySelector('#recordTransplantForm button').textContent = 'Update Transplant';
}


async function deleteTransplant(id) {
  if (!confirm('Are you sure you want to delete this transplant?')) return;

  try {
    const res = await fetch(`/delete-transplant/${id}`, {
      method: 'DELETE'
    });
    const result = await res.json();
    if (result.success) {
      fetchTransplants();
    } else {
      alert('Delete failed.');
    }
  } catch (err) {
    alert('Server error.');
  }
}

async function fetchHospitalsWithTransplants() {
  try {
    const res = await fetch('/hospitals-with-transplants');
    const { success, data } = await res.json();

    if (!success) {
      throw new Error("Failed to fetch data");
    }

    const tableBody = document.querySelector("#hospitalsTable tbody");
    tableBody.innerHTML = "";

    data.forEach(row => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${row.hospital_id}</td>
        <td>${row.transplant_count}</td>
      `;
      tableBody.appendChild(tr);
    });
  } catch (err) {
    console.error("Error fetching hospitals:", err);
  }
}

let filterCount = 0;

function addFilter() {
  const container = document.getElementById('filterContainer');

  const div = document.createElement('div');
  div.className = 'filter-row';

  div.innerHTML = `
    <select name="logical" ${filterCount === 0 ? 'disabled' : ''}>
      <option value="AND">AND</option>
      <option value="OR">OR</option>
    </select>

    <select name="field">
      <option value="hospital_id">Hospital ID</option>
      <option value="match_id">Match ID</option>
      <option value="status">Status</option>
      <option value="transplant_date">Transplant Date</option>
    </select>

    <select name="operator">
      <option value="=">=</option>
      <option value=">">></option>
      <option value="<"><</option>
    </select>

    <input type="text" name="value" placeholder="Value">
  `;

  container.appendChild(div);
  filterCount++;
}

document.getElementById('transplantFilterForm').addEventListener('submit', async function (e) {
  e.preventDefault();

  const filters = [];
  document.querySelectorAll('.filter-row').forEach(row => {
    const [logical, field, operator, value] = row.querySelectorAll('select, input');
    filters.push({
      logical: logical.disabled ? null : logical.value,
      field: field.value,
      operator: operator.value,
      value: value.value
    });
  });

  const res = await fetch('/search-transplants', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filters })
  });

  const { success, data } = await res.json();
  const tbody = document.querySelector('#transplantResults tbody');
  tbody.innerHTML = '';

  if (success && data.length > 0) {
    data.forEach(row => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${row.transplant_id}</td>
        <td>${row.hospital_id}</td>
        <td>${row.match_id}</td>
        <td>${row.status}</td>
        <td>${row.transplant_date}</td>
      `;
      tbody.appendChild(tr);
    });
  } else {
    tbody.innerHTML = `<tr><td colspan="5">No results found.</td></tr>`;
  }
});


window.onload = () => {
  fetchTransplants();
  fetchHospitalsWithTransplants();
  document.getElementById('recordTransplantForm').addEventListener('submit', recordTransplant);
};
