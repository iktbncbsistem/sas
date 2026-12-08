// js/auth.js
const loadingSection = document.getElementById('loading-section');
const loginSection = document.getElementById('login-section');
const icSection = document.getElementById('ic-section');
const alertBox = document.getElementById('alert-box');
const loggedEmailEl = document.getElementById('logged-email');
const btnGoogleLogin = document.getElementById('btn-google-login');
const btnLogout = document.getElementById('btn-logout');
const icForm = document.getElementById('ic-form');
const icInput = document.getElementById('ic-input');
const btnVerifyIc = document.getElementById('btn-verify-ic');

function showAlert(message, type = 'error') {
    alertBox.textContent = message;
    alertBox.className = `alert ${type === 'success' ? 'alert-success' : 'alert-error'}`;
    alertBox.classList.remove('hidden');
}

function clearAlert() {
    alertBox.textContent = '';
    alertBox.classList.add('hidden');
}

function showView(view) {
    loadingSection.classList.add('hidden');
    loginSection.classList.add('hidden');
    icSection.classList.add('hidden');
    view.classList.remove('hidden');
}

// Semak sesi semasa halaman dibuka & asingkan mengikut peranan
async function checkSessionAndRoute() {
    clearAlert();
    const { data: { session }, error } = await supabaseClient.auth.getSession();

    if (error || !session) {
        showView(loginSection);
        return;
    }

    const user = session.user;

    // 1. Semak peranan (role) dalam jadual profiles
    let { data: profile, error: profileErr } = await supabaseClient
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .maybeSingle();

    // Jika akaun Google baru pertama kali masuk & belum ada baris profil, cipta lalai 'student'
    if (!profile && !profileErr) {
        const { data: newProfile, error: insertErr } = await supabaseClient
            .from('profiles')
            .insert({ id: user.id, email: user.email, role: 'student' })
            .select('role')
            .single();

        if (!insertErr) profile = newProfile;
    }

    if (!profile) {
        showAlert('Gagal memuatkan profil pengguna. Sila cuba log masuk semula.');
        showView(loginSection);
        return;
    }

    // 2. Jika Pengajar atau Admin -> terus ke dashboard pengajar
    if (profile.role === 'lecturer' || profile.role === 'admin') {
        window.location.replace('lecturer.html');
        return;
    }

    // 3. Jika Pelajar -> semak sama ada akaun Google sudah diikat dalam students_master
    const { data: studentRecord } = await supabaseClient
        .from('students_master')
        .select('ic_number')
        .eq('user_id', user.id)
        .maybeSingle();

    if (studentRecord) {
        window.location.replace('student.html');
        return;
    }

    // Belum disahkan -> minta No. Kad Pengenalan untuk diikat dengan Google
    loggedEmailEl.textContent = `Log masuk sebagai: ${user.email}`;
    showView(icSection);
}

// Klik Log Masuk Google
btnGoogleLogin.addEventListener('click', async () => {
    clearAlert();
    btnGoogleLogin.disabled = true;

    const { error } = await supabaseClient.auth.signInWithOAuth({
        provider: 'google',
        options: {
            redirectTo: window.location.origin + '/index.html'
        }
    });

    if (error) {
        showAlert('Ralat sambungan Google Sign-In: ' + error.message);
        btnGoogleLogin.disabled = false;
    }
});

// Hantar No. Kad Pengenalan melalui fungsi pelayan (RPC)
icForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAlert();

    const cleanIc = icInput.value.replace(/[^0-9]/g, '');
    if (cleanIc.length !== 12) {
        showAlert('Sila masukkan 12 digit No. Kad Pengenalan tanpa tanda sengkang (-).');
        return;
    }

    btnVerifyIc.disabled = true;
    btnVerifyIc.textContent = 'Menyemak rekod...';

    const { data, error } = await supabaseClient.rpc('verify_and_bind_student', {
        input_ic: cleanIc
    });

    icInput.value = '';

    if (error) {
        showAlert('Ralat pelayan semasa pengesahan. Sila cuba lagi.');
        btnVerifyIc.disabled = false;
        btnVerifyIc.textContent = 'Sahkan Identiti';
        return;
    }

    if (!data || !data.success) {
        showAlert(data?.message || 'No. Kad Pengenalan tidak sepadan.');
        btnVerifyIc.disabled = false;
        btnVerifyIc.textContent = 'Sahkan Identiti';
        return;
    }

    showAlert('Pengesahan berjaya! Mengalihkan ke portal penilaian...', 'success');
    setTimeout(() => {
        window.location.replace('student.html');
    }, 900);
});

// Log Keluar / Tukar Akaun
btnLogout.addEventListener('click', async () => {
    await supabaseClient.auth.signOut();
    showView(loginSection);
});

// Jalankan semakan sebaik sahaja halaman dimuatkan
document.addEventListener('DOMContentLoaded', checkSessionAndRoute);
