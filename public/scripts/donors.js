let isUpdateMode = false;

async function fetchDonors(page = 1, pageSize = 10) {
  try {
    const res = await fetch(`/donors`);
    if (!res.ok) throw new Error(`Fetch failed with status: ${res.status}`);

    const { data, totalPages } = await res.json();

    console.log(`Total donors received: ${data.length}`);
    console.log("Raw donor data:", data);

    const tbody = document.querySelector('#donorTable tbody');
    tbody.innerHTML = '';

    if (data.length === 0) {
      const row = tbody.insertRow();
      row.innerHTML = `<td colspan="11">No donors found.</td>`;
      return;
    }

    data.forEach((d, index) => {
      console.log(`🔄 Rendering donor [${index}]:`, d);

      const row = tbody.insertRow();
      row.innerHTML = `
        <td>${d.donor_id}</td>
        <td>${d.name}</td>
        <td>${d.age}</td>
        <td>${d.contact}</td>
        <td>${d.sex}</td>
        <td>${d.organs_donated}</td>
        <td>${d.blood_group}</td>
        <td>${d.donor_type}</td>
        <td>${d.health_status || '-'}</td>
        <td>${d.date_of_passing || '-'}</td>
        <td>
          <button onclick="showConsentForm(${d.donor_id})">Consent</button>
          <button onclick="prefillForm(${d.donor_id})">Update</button>
          <button onclick="deleteDonor(${d.donor_id})">Delete</button>
        </td>
      `;
    });

    renderPaginationControls(page, totalPages);
  } catch (err) {
    console.error('Error during fetchDonors():', err);
  }
}

function renderPaginationControls(currentPage, totalPages) {
  const container = document.getElementById('paginationControls');
  container.innerHTML = '';

  for (let p = 1; p <= totalPages; p++) {
    const btn = document.createElement('button');
    btn.textContent = p;
    if (p === currentPage) btn.disabled = true;
    btn.addEventListener('click', () => fetchDonors(p));
    container.appendChild(btn);
  }
}

async function addDonor(event) {
  event.preventDefault();

  const donor = {
    donor_id: document.getElementById('donorId').value,
    name: document.getElementById('name').value,
    age: document.getElementById('age').value,
    contact: document.getElementById('contact').value,
    sex: document.getElementById('sex').value,
    blood_group: document.getElementById('bloodGroup').value,
    organs_donated: document.getElementById('organs').value,
    donor_type: document.getElementById('donorType').value,
    health_status: document.getElementById('healthStatus').value || null,
    date_of_passing: document.getElementById('dateOfPassing').value || null
  };

  const endpoint = isUpdateMode ? '/update-donor' : '/insert-donor';

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(donor)
    });

    const result = await res.json();
    document.getElementById('addDonorMsg').textContent = result.success
      ? (isUpdateMode ? 'Donor updated!' : 'Donor added!')
      : 'Operation failed.';

    if (result.success) {
      fetchDonors();
      document.getElementById('addDonorForm').reset();
      document.getElementById('livingFields').style.display = 'none';
      document.getElementById('deceasedFields').style.display = 'none';
      isUpdateMode = false;
      document.querySelector('#addDonorForm button').textContent = 'Add Donor';
    }
  } catch (err) {
    document.getElementById('addDonorMsg').textContent = 'Server error.';
  }
}

function prefillForm(donorId) {
  fetch(`/donors/${donorId}`)
    .then(res => res.json())
    .then(d => {
      document.getElementById('donorId').value = d.donor_id;
      document.getElementById('name').value = d.name;
      document.getElementById('age').value = d.age;
      document.getElementById('contact').value = d.contact;
      document.getElementById('sex').value = d.sex;
      document.getElementById('organs').value = d.organs_donated;
      document.getElementById('bloodGroup').value = d.blood_group;
      document.getElementById('donorType').value = d.donor_type;

      if (d.donor_type === 'Living') {
        document.getElementById('healthStatus').value = d.health_status;
        document.getElementById('livingFields').style.display = 'block';
        document.getElementById('deceasedFields').style.display = 'none';
      } else {
        document.getElementById('dateOfPassing').value = d.date_of_passing;
        document.getElementById('livingFields').style.display = 'none';
        document.getElementById('deceasedFields').style.display = 'block';
      }

      isUpdateMode = true;
      document.querySelector('#addDonorForm button').textContent = 'Update Donor';
    });
}

async function deleteDonor(donorId) {
  if (!confirm('Are you sure you want to delete this donor?')) return;

  try {
    const res = await fetch(`/delete-donor/${donorId}`, {
      method: 'DELETE'
    });
    const result = await res.json();
    if (result.success) {
      fetchDonors();
    } else {
      alert('Delete failed.');
    }
  } catch (err) {
    alert('Server error.');
  }
}

async function fetchDonorsWithProjection(attributes) {
  const res = await fetch('/donors/projection', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ attributes })
  });

  const { data } = await res.json();

  const tbody = document.querySelector('#donorTable tbody');
  const thead = document.querySelector('#donorTable thead tr');
  tbody.innerHTML = '';
  thead.innerHTML = '';

  attributes.forEach(attr => {
    const th = document.createElement('th');
    th.textContent = attr.replace(/_/g, ' ');
    thead.appendChild(th);
  });

  data.forEach(row => {
    const tr = tbody.insertRow();
    attributes.forEach(attr => {
      const td = tr.insertCell();
      td.textContent = row[attr] ?? '-';
    });
  });
}

async function fetchOlderDonors() {
  try {
    const res = await fetch('/donors-older-than-group-avg');
    const { success, data } = await res.json();

    const tbody = document.querySelector('#olderDonorsTable tbody');
    tbody.innerHTML = '';

    data.forEach(donor => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${donor.blood_group}</td>
        <td>${donor.name}</td>
        <td>${donor.age}</td>
      `;
      tbody.appendChild(tr);
    });
  } catch (err) {
    console.error('Error fetching older donors:', err);
  }
}

function showConsentForm(donorId) {
  const consentType = prompt('Consent Type:');
  const consentDate = prompt('Consent Date (YYYY-MM-DD):');
  const provider = prompt('Provider:');

  if (!consentType || !consentDate || !provider) return;

  const consent = {
    donor_id: donorId,
    type: consentType,
    date: consentDate,
    provider: provider
  };

  fetch('/insert-consent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(consent)
  })
    .then(res => res.json())
    .then(result => {
      alert(result.success ? 'Consent recorded!' : 'Insert failed.');
    })
    .catch(err => alert('Server error.'));
}

document.getElementById('projectionForm').addEventListener('submit', function (e) {
  e.preventDefault();
  const checked = Array.from(document.querySelectorAll('input[name="attrs"]:checked'))
    .map(cb => cb.value);
  fetchDonorsWithProjection(checked);
});

window.onload = () => {
  fetchDonors();
  document.getElementById('addDonorForm').addEventListener('submit', addDonor);

  document.getElementById('donorType').addEventListener('change', (e) => {
    const type = e.target.value;
    document.getElementById('livingFields').style.display = type === 'Living' ? 'block' : 'none';
    document.getElementById('deceasedFields').style.display = type === 'Deceased' ? 'block' : 'none';
  });

  document.getElementById('livingFields').style.display = 'block';
  document.getElementById('deceasedFields').style.display = 'none';
};
