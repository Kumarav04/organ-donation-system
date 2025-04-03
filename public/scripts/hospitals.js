let isUpdateMode = false;

async function fetchHospitals(page = 1, pageSize = 10) {
  try {
    const res = await fetch(`/hospitals?page=${page}&limit=${pageSize}`);
    const { data, totalPages } = await res.json();

    const tbody = document.querySelector('#hospitalTable tbody');
    tbody.innerHTML = '';
    data.forEach(h => {
      const row = tbody.insertRow();
      row.innerHTML = `
        <td>${h.hospital_id}</td>
        <td>${h.name}</td>
        <td>${h.location}</td>
        <td>${h.capacity}</td>
        <td>
          <button onclick="prefillHospitalForm(${h.hospital_id})">Update</button>
          <button onclick="deleteHospital(${h.hospital_id})">Delete</button>
        </td>
      `;
    });

    renderPaginationControls(page, totalPages);
  } catch (err) {
    console.error('Failed to fetch hospitals:', err);
  }
}

function renderPaginationControls(currentPage, totalPages) {
  const container = document.getElementById('paginationControls');
  container.innerHTML = '';

  for (let p = 1; p <= totalPages; p++) {
    const btn = document.createElement('button');
    btn.textContent = p;
    if (p === currentPage) btn.disabled = true;
    btn.addEventListener('click', () => fetchHospitals(p));
    container.appendChild(btn);
  }
}

async function addHospital(event) {
  event.preventDefault();

  const hospital = {
    hospital_id: document.getElementById('hospitalIdInput').value,
    name: document.getElementById('name').value,
    location: document.getElementById('location').value,
    capacity: document.getElementById('capacity').value
  };

  const endpoint = isUpdateMode ? '/update-hospital' : '/insert-hospital';

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(hospital)
    });

    const result = await res.json();
    document.getElementById('addHospitalMsg').textContent = result.success
      ? (isUpdateMode ? 'Hospital updated!' : 'Hospital added!')
      : 'Operation failed.';

    if (result.success) {
      fetchHospitals();
      document.getElementById('addHospitalForm').reset();
      isUpdateMode = false;
      document.querySelector('#addHospitalForm button').textContent = 'Add Hospital';
    }
  } catch (err) {
    document.getElementById('addHospitalMsg').textContent = 'Server error.';
  }
}

function prefillHospitalForm(id) {
  fetch(`/hospitals/${id}`)
    .then(res => res.json())
    .then(h => {
      document.getElementById('hospitalIdInput').value = h.hospital_id;
      document.getElementById('name').value = h.name;
      document.getElementById('location').value = h.location;
      document.getElementById('capacity').value = h.capacity;

      isUpdateMode = true;
      document.querySelector('#addHospitalForm button').textContent = 'Update Hospital';
    });
}

async function deleteHospital(id) {
  if (!confirm('Are you sure you want to delete this hospital?')) return;

  try {
    const res = await fetch(`/delete-hospital/${id}`, {
      method: 'DELETE'
    });
    const result = await res.json();
    if (result.success) {
      fetchHospitals();
    } else {
      alert('Delete failed.');
    }
  } catch (err) {
    alert('Server error.');
  }
}

async function recordDonation(event) {
  event.preventDefault();

  const donation = {
    donation_date: document.getElementById('donationDate').value,
    donor_id: document.getElementById('donorId').value,
    hospital_id: document.getElementById('hospitalId').value
  };

  try {
    const res = await fetch('/record-donation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(donation)
    });

    const result = await res.json();
    document.getElementById('donationMsg').textContent = result.success
      ? 'Donation recorded!'
      : 'Insert failed.';

    if (result.success) {
      document.getElementById('recordDonationForm').reset();
    }
  } catch (err) {
    document.getElementById('donationMsg').textContent = 'Server error.';
  }
}

async function fetchDonations(page = 1, pageSize = 10) {
  try {
    const res = await fetch(`/donations?page=${page}&limit=${pageSize}`);
    const { data, totalPages } = await res.json();

    const tbody = document.querySelector('#donationTable tbody');
    tbody.innerHTML = '';
    data.forEach(d => {
      const row = tbody.insertRow();
      row.innerHTML = `
        <td>${d.donation_id}</td>
        <td>${d.donation_date}</td>
        <td>${d.donor_id}</td>
        <td>${d.hospital_id}</td>
      `;
    });

    renderDonationPaginationControls(page, totalPages);
  } catch (err) {
    console.error('Failed to fetch donations:', err);
  }
}

function renderDonationPaginationControls(currentPage, totalPages) {
  const container = document.getElementById('donationPaginationControls');
  container.innerHTML = '';

  for (let p = 1; p <= totalPages; p++) {
    const btn = document.createElement('button');
    btn.textContent = p;
    if (p === currentPage) btn.disabled = true;
    btn.addEventListener('click', () => fetchDonations(p));
    container.appendChild(btn);
  }
}

async function fetchHospitalsAboveAvgTransplants() {
  try {
    const res = await fetch('/hospitals-above-avg-transplants');
    const { success, hospitals } = await res.json();

    if (!success) throw new Error("Failed to fetch data.");

    const resultContainer = document.getElementById('aboveAvgHospitals');
    resultContainer.innerHTML = '<h3>Hospitals with Above-Average Transplants</h3>';

    if (hospitals.length === 0) {
      resultContainer.innerHTML += "<p>No hospitals found.</p>";
      return;
    }

    const table = document.createElement('table');
    table.innerHTML = `<thead>
        <tr>
          <th>Hospital ID</th>
          <th>Name</th>
          <th>Location</th>
          <th>Transplant Count</th>
        </tr>
      </thead><tbody></tbody>`;
    const tbody = table.querySelector('tbody');

    hospitals.forEach(h => {
      const row = tbody.insertRow();
      row.innerHTML = `<td>${h.hospital_id}</td><td>${h.name}</td><td>${h.location}</td><td>${h.transplant_count}</td>`;
    });

    resultContainer.appendChild(table);
  } catch (err) {
    console.error(err);
    document.getElementById('aboveAvgHospitals').innerHTML = "<p>Failed to load data.</p>";
  }
}



window.onload = () => {
  fetchHospitals();
  fetchDonations();
  document.getElementById('addHospitalForm').addEventListener('submit', addHospital);
  document.getElementById('recordDonationForm').addEventListener('submit', recordDonation);
};
