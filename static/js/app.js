document.addEventListener('DOMContentLoaded', () => {
    // Basic Routing
    const navLinks = document.querySelectorAll('.nav-links li');
    const views = document.querySelectorAll('.view-container');

    window.switchView = function(viewId) {
        // Update active nav
        navLinks.forEach(link => {
            if(link.getAttribute('data-view') === viewId) link.classList.add('active');
            else link.classList.remove('active');
        });

        // Update active view
        views.forEach(view => {
            if(view.id === 'view-' + viewId) view.classList.remove('hidden');
            else view.classList.add('hidden');
        });

        if (viewId === 'leads') fetchLeads();
        if (viewId === 'calls') fetchCalls();
        if (viewId === 'settings') fetchTenant();
    };

    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            switchView(link.getAttribute('data-view'));
        });
    });

    // Modal Logic
    const modal = document.getElementById("transcript-modal");
    const span = document.getElementsByClassName("close-modal")[0];
    
    window.openTranscript = function(text) {
        document.getElementById('transcript-text').innerText = text || "No transcript available for this call.";
        modal.style.display = "block";
    }

    span.onclick = () => modal.style.display = "none";
    window.onclick = (event) => {
        if (event.target == modal) modal.style.display = "none";
    }

    // API Handling
    async function fetchTenant() {
        try {
            const res = await fetch('/api/tenant');
            const data = await res.json();
            
            document.getElementById('tenant-name').innerText = data.business_name || 'Everything Truckin';
            if(data.business_name) {
                document.getElementById('tenant-avatar').innerText = data.business_name.charAt(0).toUpperCase();
            }
            
            const promptTextArea = document.getElementById('system-prompt');
            if (promptTextArea && data.system_prompt) {
                promptTextArea.value = data.system_prompt;
            }
            return data;
        } catch (e) {
            console.error(e);
        }
    }

    async function fetchDashboardStats() {
        try {
            const callsRes = await fetch('/api/calls');
            const leadsRes = await fetch('/api/leads');
            
            const calls = await callsRes.json();
            const leads = await leadsRes.json();

            document.getElementById('metric-calls').innerText = calls.length;
            document.getElementById('metric-leads').innerText = leads.length;
            
            const totalDuration = calls.reduce((acc, call) => acc + (call.duration_seconds || 0), 0);
            document.getElementById('metric-minutes').innerText = (totalDuration / 60).toFixed(1);

            // Populate high value leads
            const highValue = leads.filter(l => l.is_high_value);
            const hvBody = document.getElementById('high-value-leads-body');
            hvBody.innerHTML = '';
            
            if (highValue.length === 0) {
                hvBody.innerHTML = '<tr><td colspan="4" style="text-align:center;color:var(--text-muted)">No high value leads yet.</td></tr>';
            } else {
                highValue.slice(0, 5).forEach(lead => {
                    const parsed = typeof lead.lead_data === 'string' ? JSON.parse(lead.lead_data) : lead.lead_data;
                    const date = new Date(lead.created_at).toLocaleDateString();
                    hvBody.innerHTML += `
                        <tr>
                            <td><strong>${parsed.caller_name || 'N/A'}</strong></td>
                            <td>${parsed.company_name || 'N/A'}</td>
                            <td><span class="badge high">${parsed.fleet_size || 0} Trucks</span></td>
                            <td>${date}</td>
                        </tr>
                    `;
                });
            }
        } catch(e) { console.error('Error fetching dashboard', e); }
    }

    async function fetchLeads() {
        try {
            const res = await fetch('/api/leads');
            const leads = await res.json();
            const body = document.getElementById('leads-body');
            body.innerHTML = '';

            if (leads.length === 0) {
                body.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted)">No leads generated yet.</td></tr>';
                return;
            }

            leads.forEach(lead => {
                const parsed = typeof lead.lead_data === 'string' ? JSON.parse(lead.lead_data) : lead.lead_data;
                const statusBadge = lead.is_high_value ? '<span class="badge high">High Value</span>' : '<span class="badge normal">Standard</span>';
                
                body.innerHTML += `
                    <tr>
                        <td>#${lead.id}</td>
                        <td><strong>${parsed.caller_name || 'N/A'}</strong></td>
                        <td>${parsed.company_name || 'N/A'}</td>
                        <td>${parsed.fleet_size || 0}</td>
                        <td>${statusBadge}</td>
                    </tr>
                `;
            });
        } catch(e) { console.error(e); }
    }

    async function fetchCalls() {
        try {
            const res = await fetch('/api/calls');
            const calls = await res.json();
            const body = document.getElementById('calls-body');
            body.innerHTML = '';

            if (calls.length === 0) {
                body.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted)">No calls logged yet.</td></tr>';
                return;
            }

            calls.forEach(call => {
                const duration = Math.floor(call.duration_seconds / 60) + "m " + (call.duration_seconds % 60) + "s";
                const cleanContent = call.transcript ? call.transcript.replace(/"/g, '&quot;').replace(/'/g, "\\'") : '';
                
                body.innerHTML += `
                    <tr>
                        <td style="font-family: monospace; color: var(--text-muted);">${call.call_sid.substring(0, 12)}...</td>
                        <td>${call.from_number || 'Unknown'}</td>
                        <td>${duration}</td>
                        <td><span class="badge normal">${call.status}</span></td>
                        <td>
                            <button class="btn btn-outline" style="padding: 5px 12px; font-size: 0.8rem;" onclick="openTranscript('${cleanContent}')">View</button>
                        </td>
                    </tr>
                `;
            });
        } catch(e) { console.error(e); }
    }

    // Save Settings
    document.getElementById('save-settings').addEventListener('click', async () => {
        const text = document.getElementById('system-prompt').value;
        const btn = document.getElementById('save-settings');
        const status = document.getElementById('save-status');
        
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';
        
        try {
            await fetch('/api/tenant', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ system_prompt: text })
            });
            
            btn.innerHTML = '<i class="fa-solid fa-save"></i> Save Changes';
            status.style.opacity = '1';
            setTimeout(() => status.style.opacity = '0', 3000);
        } catch (e) {
            console.error(e);
            btn.innerHTML = 'Error!';
            setTimeout(() => btn.innerHTML = '<i class="fa-solid fa-save"></i> Save Changes', 2000);
        }
    });

    // Init
    fetchTenant();
    fetchDashboardStats();
});
