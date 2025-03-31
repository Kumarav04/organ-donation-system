// donors.js

async function fetchDonors(page = 1, pageSize = 10) {
    try {
      const res = await fetch(`/donors?page=${page}&limit=${pageSize}`);
      const { data, totalPages } = await res.json();
  
      const tbody = document.querySelector('#donorTable tbody');
      tbody.innerHTML = '';
      data.forEach(d => {
        const row = tbody.insertRow();
        row.innerHTML = `
          <td>${d.name}</td>
          <td>${d.age}</td>
          <td>${d.dob}</td>
          <td>${d.contact}</td>
          <td>${d.sex}</td>
          <td>${d.blood_group}</td>
          <td>${d.organs_donated}</td>
          <td>${d.donor_type}</td>
          <td>${d.donor_type === 'living' ? d.health_status : d.date_of_passing || ''}</td>
          <td><button onclick="showConsentForm(${d.donor_id})">Consent</button></td>
        `;
      });
  
      renderPaginationControls(page, totalPages);
    } catch (err) {
      console.error('Failed to fetch donors:', err);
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
      name: document.getElementById('name').value,
      age: document.getElementById('age').value,
      dob: document.getElementById('dob').value,
      contact: document.getElementById('contact').value,
      sex: document.getElementById('sex').value,
      blood_group: document.getElementById('bloodGroup').value,
      organs_donated: document.getElementById('organsDonated').value,
      donor_type: document.getElementById('donorType').value,
      health_status: document.getElementById('healthStatus').value || null,
      date_of_passing: document.getElementById('dateOfPassing').value || null
    };
  
    try {
      const res = await fetch('/insert-donor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(donor)
      });
  
      const result = await res.json();
      document.getElementById('addDonorMsg').textContent = result.success ? 'Donor added!' : 'Insert failed.';
      if (result.success) {
        fetchDonors();
        document.getElementById('addDonorForm').reset();
      }
    } catch (err) {
      document.getElementById('addDonorMsg').textContent = 'Server error.';
    }
  }
  
  // Consent form logic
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
  
  window.onload = () => {
    fetchDonors();
    document.getElementById('addDonorForm').addEventListener('submit', addDonor);
  };
  