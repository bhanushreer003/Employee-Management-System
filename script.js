/* =========================================================
   EMPLOYEE MANAGEMENT SYSTEM
   JavaScript + Flask Backend
   COMPLETE SCRIPT
========================================================= */


/* =========================================================
   API
========================================================= */

const API_URL = "/api";


/* =========================================================
   GLOBAL DATA
========================================================= */

let employees = [];
let attendanceRecords = [];
let departments = [];
let leaveRecords = [];

let editingEmployeeId = null;
let editingDepartmentId = null;
let editingAttendanceId = null;
let currentUser = null;
let currentRole = null;
let applicationInitialized = false;


/* =========================================================
   DOM READY
========================================================= */

document.addEventListener("DOMContentLoaded", () => {
    setupLogin();
});


// =======================================================
// LOGIN / AUTHENTICATION
// =======================================================

function setupLogin() {

    const loginButton = document.getElementById("loginButton");
    const usernameInput = document.getElementById("loginUsername");
    const passwordInput = document.getElementById("loginPassword");
    const loginError = document.getElementById("loginError");

    if (!loginButton) {
        console.error("Login button not found.");
        return;
    }

    loginButton.addEventListener("click", handleLogin);

    // Allow Enter key to login
    if (usernameInput) {
        usernameInput.addEventListener("keydown", function (event) {
            if (event.key === "Enter") {
                handleLogin();
            }
        });
    }

    if (passwordInput) {
        passwordInput.addEventListener("keydown", function (event) {
            if (event.key === "Enter") {
                handleLogin();
            }
        });
    }

    if (loginError) {
        loginError.style.display = "none";
    }

    // Check if user already has an active session
    checkLoginStatus();
}


async function handleLogin() {

    const usernameInput = document.getElementById("loginUsername");
    const passwordInput = document.getElementById("loginPassword");
    const loginError = document.getElementById("loginError");
    const loginButton = document.getElementById("loginButton");

    const username = usernameInput.value.trim();
    const password = passwordInput.value;

    loginError.style.display = "none";

    if (!username || !password) {
        loginError.textContent = "Please enter username and password.";
        loginError.style.display = "block";
        return;
    }

    loginButton.disabled = true;
    loginButton.textContent = "Logging in...";

    try {

        const result = await apiRequest(
            "/login",
            "POST",
            {
                username: username,
                password: password
            }
        );

        console.log("Login response:", result);

        currentUser = result.user || result;
        // currentRole = currentUser.role;
        currentRole = String(currentUser.role || "").trim().toLowerCase();

        console.log("Logged in user:", currentUser);
        console.log("User role:", currentRole);

        // Hide login screen
        const loginScreen = document.getElementById("loginScreen");

        if (loginScreen) {
            loginScreen.style.display = "none";
        }

        // Initialize EMS only after successful login
        await initializeApplication();

    } catch (error) {

        console.error("Login failed:", error);

        loginError.textContent =
            error.message || "Invalid username or password.";

        loginError.style.display = "block";

    } finally {

        loginButton.disabled = false;
        loginButton.textContent = "Login";
    }
}

// =======================================================
// LOGIN Status
// =======================================================

async function checkLoginStatus() {

    try {

        const result = await apiRequest("/me");

        if (result && result.user) {

            // currentUser = result.user;
            // currentRole = currentUser.role;

            currentUser = result.user;
            currentRole = String(currentUser.role || "").trim().toLowerCase();
            

            const loginScreen =
                document.getElementById("loginScreen");

            if (loginScreen) {
                loginScreen.style.display = "none";
            }

            await initializeApplication();

        }

    } catch (error) {

        console.log("No active login session.");

        const loginScreen =
            document.getElementById("loginScreen");

        if (loginScreen) {
            loginScreen.style.display = "flex";
        }
    }
}


function updateHeaderProfile() {

    if (!currentUser) return;

    const username =
        currentUser.username ||
        currentUser.name ||
        "User";

    const role = String(
        currentUser.role || "employee"
    ).toLowerCase();

    // const roleLabel = {
    //     admin: "Administrator",
    //     hr: "Human Resources",
    //     employee: "Employee"
    // };

    const roleLabel = {
    admin: "Admin",
    management: "Management",
    hr: "HR",
    employee: "Employee"
};

    const displayRole = roleLabel[role] || role;

    const nameElement =
        document.getElementById("headerProfileName");

    const roleElement =
        document.getElementById("headerProfileRole");

    const avatarElement =
        document.getElementById("headerProfileAvatar");

    const menuUsername =
        document.getElementById("profileMenuUsername");

    const menuRole =
        document.getElementById("profileMenuRole");

    if (nameElement) nameElement.textContent = username;
    if (roleElement) roleElement.textContent = displayRole;

    if (avatarElement) {
        avatarElement.textContent =
            username.charAt(0).toUpperCase();
    }

    if (menuUsername) menuUsername.textContent = username;
    if (menuRole) menuRole.textContent = displayRole;
}



    /* =========================================================
    INITIALIZE APPLICATION
    ========================================================= */

    async function initializeApplication() {

        if (!currentUser) {
            return;
        }
        
    updateHeaderProfile();

setupSidebar();

if (!applicationInitialized) {

    setupEmployeeEvents();
    setupAttendanceEvents();
    setupDepartmentEvents();
    setupLeaveEvents();
    setupReportEvents();
    setupProfileEvents();
    setupUserAccountEvents();
    setupHeaderProfileDropdown();
    setupTheme();
    setupLogout();

    applicationInitialized = true;
}

setTodayDate();

await loadEmployees();
await loadLeaves();

// ADMIN AND HR
// if (currentRole === "admin" || currentRole === "hr") {

if (
    currentRole === "admin" ||
    currentRole === "hr" ||
    currentRole === "management"
) {

    await loadDepartments();
    await loadAttendance();
    await loadDashboard();


            showSection("dashboardSection");
            return;
        }

        // EMPLOYEE
        if (currentRole === "employee") {

            const employeeId = currentUser.employee_id;

            if (!employeeId) {
                console.error("No employee ID is linked to this user account.");
                return;
            }

            loadEmployeeSelfProfile(employeeId);

            showSection("employeeSelfProfileSection");
            return;
        }
    }


    /* =========================================================
    SIDEBAR NAVIGATION
    ========================================================= */

    function setupSidebar() {

        const dashboardButton =
            document.getElementById("dashboardButton");

        const employeesButton =
            document.getElementById("employeesButton");

        const attendanceButton =
            document.getElementById("attendanceButton");

        const departmentsButton =
            document.getElementById("departmentsButton");

        const reportsButton =
            document.getElementById("reportsButton");

        const leaveButton =
            document.getElementById("leaveButton");

        const userAccountsButton =
            document.getElementById("userAccountsButton");


        // Reset sidebar visibility before applying role permissions
    [
        dashboardButton,
        employeesButton,
        attendanceButton,
        departmentsButton,
        reportsButton,
        leaveButton,
        userAccountsButton
    ].forEach(button => {
        if (button) {
            button.style.display = "";
        }
    });


        /* LEAVE */

    if (leaveButton) {
        leaveButton.type = "button";

        leaveButton.addEventListener("click", function (event) {
            event.preventDefault();
            showSection("leaveSection");
        });
    }

        /* =====================================================
        EMPLOYEE ROLE PERMISSIONS
        ===================================================== */

        if (currentRole === "employee") {

            if (attendanceButton) {
                attendanceButton.style.display = "none";
            }

            if (departmentsButton) {
                departmentsButton.style.display = "none";
            }

            if (reportsButton) {
                reportsButton.style.display = "none";
            }

            if (userAccountsButton) {
                userAccountsButton.style.display = "none";
            }
        }


        /* =====================================================
        HR ROLE PERMISSIONS
        ===================================================== */

        if (currentRole === "hr") {

            if (userAccountsButton) {
                userAccountsButton.style.display = "none";
            }
        }


        /* =====================================================
        DASHBOARD
        ===================================================== */

        if (dashboardButton) {

            dashboardButton.type = "button";

            dashboardButton.addEventListener(
                "click",
                function (event) {

                    event.preventDefault();

                    showSection("dashboardSection");
                }
            );
        }


        /* =====================================================
        EMPLOYEES
        ===================================================== */
        
        
        if (employeesButton) {

        employeesButton.type = "button";

        employeesButton.addEventListener(
            "click",
            function (event) {

                event.preventDefault();

                if (
                    String(currentRole || "").toLowerCase() === "employee"
                ) {
                    showSection("employeeSelfProfileSection");
                } else {
                    showSection("employeeSection");
                }
            }
        );
    }


    /* =====================================================
       ATTENDANCE
    ===================================================== */

    if (attendanceButton) {

        attendanceButton.type = "button";

        attendanceButton.addEventListener(
            "click",
            function (event) {

                event.preventDefault();

                showSection("attendanceSection");
            }
        );
    }


    /* =====================================================
       DEPARTMENTS
    ===================================================== */

    if (departmentsButton) {

        departmentsButton.type = "button";

        departmentsButton.addEventListener(
            "click",
            function (event) {

                event.preventDefault();

                showSection("departmentsSection");
            }
        );
    }


    /* =====================================================
       REPORTS
    ===================================================== */

    if (reportsButton) {

        reportsButton.type = "button";

        reportsButton.addEventListener(
            "click",
            function (event) {

                event.preventDefault();

                showSection("reportsSection");
            }
        );
    }


    /* =====================================================
       USER ACCOUNTS
    ===================================================== */

    if (userAccountsButton) {

        userAccountsButton.type = "button";

        userAccountsButton.addEventListener(
            "click",
            function (event) {

                event.preventDefault();

                showSection("userAccountsSection");
                loadUserEmployees();
                loadUserAccounts();
            }
        );
    }
}


/* =====================================================
userEmployee
===================================================== */

async function loadUserEmployees() {
    try {
        const result = await apiRequest("/employees");

        const employees = Array.isArray(result) ? result : [];

        const select = document.getElementById("userEmployee");

        if (!select) {
            console.error("userEmployee not found");
            return;
        }

        select.innerHTML = `
            <option value="">Select Employee</option>
        `;

        employees.forEach(employee => {
            const option = document.createElement("option");

            option.value = employee.id;

            option.textContent =
                `${employee.id} - ${employee.name}`;

            select.appendChild(option);
        });

    } catch (error) {
        console.error("Failed to load employees for user account:", error);
    }
}


/* =====================================================
   LOAD USER ACCOUNTS
===================================================== */


async function editUserAccount(userId) {

    try {

        const result = await apiRequest("/users");

        const userList = Array.isArray(result) ? result : [];

        const user = userList.find(
            item => Number(item.id) === Number(userId)
        );

        if (!user) {
            alert("User account not found.");
            return;
        }

        if (user.role === "admin") {
            alert("Admin accounts cannot be edited.");
            return;
        }

        const newUsername = prompt(
            "Enter the new username:",
            user.username || ""
        );

        if (newUsername === null) return;

        if (!newUsername.trim()) {
            alert("Username cannot be empty.");
            return;
        }

        const newRole = prompt(
            "Enter the role (hr or employee):",
            user.role || "employee"
        );

        if (newRole === null) return;

        const role = newRole.trim().toLowerCase();

        // if (!["hr", "employee"].includes(role)) {
        if (!["hr", "employee", "management"].includes(role)) {
            alert("Invalid role. Use hr or employee.");
            return;
        }
    

        let employeeId = "";

        if (role === "employee") {

            employeeId = prompt(
                "Enter the Employee ID:",
                user.employee_id || ""
            );

            if (employeeId === null) return;

            employeeId = employeeId.trim();

            if (!employeeId) {
                alert("Employee ID is required.");
                return;
            }
        }

        if (!confirm("Save these user account changes?")) {
            return;
        }

        const updateResult = await apiRequest(
            `/users/${userId}`,
            "PUT",
            {
                username: newUsername.trim(),
                role: role,
                employee_id: employeeId || null
            }
        );

        alert(
            updateResult.message ||
            "User account updated successfully."
        );

        await loadUserAccounts();

    } catch (error) {

        console.error("Failed to edit user account:", error);

        alert(
            "Unable to update user account. Check the browser console."
        );
    }
}


/* =====================================================
   Delete User Account function 
===================================================== */

async function deleteUserAccount(userId) {

    if (!confirm(
        "Are you sure you want to delete this user account?\n\n" +
        "Only the login account will be deleted. " +
        "The employee profile, attendance, and leave records will remain."
    )) {
        return;
    }

    try {

        const result = await apiRequest(
            `/users/${userId}`,
            "DELETE"
        );

        alert(
            result.message ||
            "User account deleted successfully."
        );

        await loadUserAccounts();

    } catch (error) {

        console.error("Failed to delete user account:", error);

        alert(
            "Unable to delete user account. Check the browser console."
        );
    }
}


/* =====================================================
   Change user password 
===================================================== */

// async function changeUserPassword(userId) {

//     const newPassword = prompt(
//         "Enter the new password (minimum 8 characters):"
//     );if (!["hr", "employee"].includes(role)) {

//     if (newPassword === null) return;

//     if (newPassword.length < 8 || !newPassword.trim()) {
//         alert("Password must be at least 8 characters long.");
//         return;
//     }

//     const confirmPassword = prompt(
//         "Confirm the new password:"
//     );

//     if (confirmPassword === null) return;

//     if (newPassword !== confirmPassword) {
//         alert("Passwords do not match.");
//         return;
//     }

//     try {
//         const result = await apiRequest(
//             `/users/${userId}/password`,
//             "PUT",
//             {
//                 new_password: newPassword
//             }
//         );

//         alert(
//             result.message ||
//             "Password updated successfully."
//         );

//     } catch (error) {
//         console.error("Failed to change password:", error);
//         alert("Unable to change password. Check the browser console.");
//     }
// }}


/* =====================================================
   Change user password
===================================================== */

async function changeUserPassword(userId) {

    const newPassword = prompt(
        "Enter the new password (minimum 8 characters):"
    );

    if (newPassword === null) return;

    if (newPassword.length < 8 || !newPassword.trim()) {
        alert("Password must be at least 8 characters long.");
        return;
    }

    const confirmPassword = prompt(
        "Confirm the new password:"
    );

    if (confirmPassword === null) return;

    if (newPassword !== confirmPassword) {
        alert("Passwords do not match.");
        return;
    }

    try {
        const result = await apiRequest(
            `/users/${userId}/password`,
            "PUT",
            {
                new_password: newPassword
            }
        );

        alert(
            result.message ||
            "Password updated successfully."
        );

    } catch (error) {
        console.error("Failed to change password:", error);
        alert("Unable to change password. Check the browser console.");
    }
}


async function editUserAccount(userId) {

const result = await apiRequest("/users");

const userList = Array.isArray(result) ? result : [];

const user = userList.find(
    item => Number(item.id) === Number(userId)
);

    if (!user) {
        alert("User account not found.");
        return;
    }

    if (user.role === "admin" && user.username === "admin") {
        alert("The main Admin account cannot be edited.");
        return;
    }

    const newUsername = prompt(
        "Enter the new username:",
        user.username || ""
    );

    if (newUsername === null) return;

    if (!newUsername.trim()) {
        alert("Username cannot be empty.");
        return;
    }

    const newRole = prompt(
        "Enter the role (admin, hr, employee):",
        user.role || "employee"
    );

    if (newRole === null) return;

    const role = newRole.trim().toLowerCase();

    if (!["admin", "hr", "employee"].includes(role)) {
        alert("Invalid role. Use admin, hr, or employee.");
        return;
    }

    let employeeId = user.employee_id || "";

    // if (role === "employee") {
    if (role === "employee" || role === "hr") {
        employeeId = prompt(
            "Enter the Employee ID (for example, EMP003):",
            employeeId
        );

        if (employeeId === null) return;

        employeeId = employeeId.trim();

        // if (!employeeId) {
        if (role === "employee" && !employeeId) {
            alert("Employee ID is required for employee accounts.");
            return;
        }
    } else {
        employeeId = "";
    }

    if (!confirm("Save these user account changes?")) {
        return;
    }

    try {
        const result = await apiRequest(
            `/users/${userId}`,
            "PUT",
            {
                username: newUsername.trim(),
                role: role,
                employee_id: employeeId || null
            }
        );

        alert(
            result.message ||
            "User account updated successfully."
        );

        await loadUserAccounts();

    } catch (error) {
        console.error("Failed to edit user account:", error);
        alert("Unable to update user account. Check the browser console.");
    }
}



/* =====================================================
   saveUserButton 
===================================================== */

const saveUserButton = document.getElementById("saveUserButton");

if (saveUserButton) {

    saveUserButton.addEventListener("click", async function () {

        const username =
            document.getElementById("userUsername").value.trim();

        const password =
            document.getElementById("userPassword").value.trim();

        const role =
            document.getElementById("userRole").value;

        const employeeId =
            document.getElementById("userEmployee").value;


        if (!username || !password) {

            alert("Please enter username and password.");

            return;
        }


        if (role === "employee" && !employeeId) {

            alert("Please select an employee.");

            return;
        }


        const userData = {

            username: username,

            password: password,

            role: role,

            employee_id:
                role === "employee"
                    ? employeeId
                    : null
        };


        try {

            await apiRequest(
                "/users",
                "POST",
                userData
            );


            alert("User account created successfully.");


            document.getElementById("userUsername").value = "";

            document.getElementById("userPassword").value = "";

            document.getElementById("userRole").value = "hr";

            document.getElementById("userEmployee").value = "";


            await loadUserAccounts();

        }
        catch (error) {

            console.error(
                "Failed to create user account:",
                error
            );

            alert(
                error.message ||
                "Failed to create user account."
            );
        }

    });

}


/* =====================================================
   TOGGLE USER ACCOUNT FORM
===================================================== */

const toggleUserAccountFormButton =
    document.getElementById("toggleUserAccountFormButton");

const userAccountForm =
    document.getElementById("userAccountForm");

if (toggleUserAccountFormButton && userAccountForm) {

    toggleUserAccountFormButton.addEventListener("click", function () {

        const isClosed =
            window.getComputedStyle(userAccountForm).display === "none";

        if (isClosed) {

            userAccountForm.style.display = "block";

            toggleUserAccountFormButton.textContent =
                "− Close User Account Form";

        } else {

            userAccountForm.style.display = "none";

            toggleUserAccountFormButton.textContent =
                "+ Create User Account";
        }
    });
}



/* =========================================================
   SHOW SECTION — ROLE-BASED ACCESS
========================================================= */

function showSection(sectionId) {

    if (!currentUser || !currentRole) {
        console.error("No logged-in user.");
        return;
    }

    const role = String(currentRole).toLowerCase();

    const allowedSections = {

        admin: [
            "dashboardSection",
            "employeeSection",
            "attendanceSection",
            "departmentsSection",
            "leaveSection",
            "reportsSection",
            "userAccountsSection"
        ],

        management: [
            "dashboardSection",
            "employeeSection",
            "attendanceSection",
            "departmentsSection",
            "leaveSection",
            "reportsSection",
            "userAccountsSection"
        ],

        hr: [
            "dashboardSection",
            "employeeSection",
            "attendanceSection",
            "departmentsSection",
            "leaveSection",
            "reportsSection"
        ],

        employee: [
        "dashboardSection",
        "employeeSelfProfileSection",
        "leaveSection"
    ]
    };

    // Reject sections not permitted for this role
    if (
        !allowedSections[role] ||
        !allowedSections[role].includes(sectionId)
    ) {
        console.warn(
            "Access denied:",
            role,
            sectionId
        );

        alert("You do not have permission to access this section.");

        return;
    }

    
const sectionIds = [
    "dashboardSection",
    "employeeSection",
    "employeeSelfProfileSection",
    "attendanceSection",
    "departmentsSection",
    "leaveSection",
    "reportsSection",
    "userAccountsSection"
];


    // Hide all sections
    sectionIds.forEach(id => {

        const section = document.getElementById(id);

        if (section) {
            section.style.display = "none";
        }
    });

    const selectedSection =
        document.getElementById(sectionId);

    if (!selectedSection) {
        console.error("Section not found:", sectionId);
        return;
    }

    selectedSection.style.display = "block";

    // Dashboard — Admin, HR and Employee
// if (sectionId === "dashboardSection") {
//     if (role === "admin" || role === "hr") {
//         loadDashboard();
//     }
// }


if (sectionId === "dashboardSection") {
    if (
        role === "admin" ||
        role === "hr" ||
        role === "management"
    ) {
        loadDashboard();
    }
}

    // Employee profile
    if (sectionId === "employeeSection") {

        loadEmployees();

        // Departments are management data
        if (role === "admin" || role === "hr") {
            loadDepartments();
        }
    }

    // Attendance — management roles only
    if (sectionId === "attendanceSection") {
        loadEmployees();
        loadAttendance();
    }

    // Departments — management roles only
    if (sectionId === "departmentsSection") {
        loadDepartments();
    }

    // Leave — employees can access their own leave
    if (sectionId === "leaveSection") {
        loadEmployees();
        loadLeaves();
    }

    // Reports — management roles only
    if (sectionId === "reportsSection") {
        loadEmployees();
        loadAttendance();
        loadLeaves();
    }

    // User Accounts — Admin only
    if (sectionId === "userAccountsSection") {
        loadEmployees();
        loadUserAccountEmployees();
        loadUserAccounts();
    }
}



/* =========================================================
   API REQUEST
========================================================= */

async function apiRequest(
    endpoint,
    method = "GET",
    data = null
) {

    const options = {
        method: method,
        headers: {
            "Content-Type": "application/json"
        }
    };


    if (data !== null) {
        options.body = JSON.stringify(data);
    }


    try {

        const response =
            await fetch(API_URL + endpoint, options);


        let result = null;


        try {

            result =
                await response.json();

        }
        catch (jsonError) {

            result = null;
        }


        if (!response.ok) {

            const message =
                result && result.error
                    ? result.error
                    : `Request failed (${response.status})`;

            throw new Error(message);
        }


        return result;

    }
    catch (error) {

        console.error(
            "API Error:",
            endpoint,
            error
        );

        throw error;
    }
}


 /* =========================================================
    EMPLOYEE EVENTS
 ========================================================= */

function setupEmployeeEvents() {

    const addButton =
        document.getElementById("addEmployeeButton");

    const saveButton =
        document.getElementById("saveEmployeeButton");

    const cancelButton =
        document.getElementById("cancelEmployeeButton");

    const searchInput =
        document.getElementById("searchEmployee");

    const departmentFilter =
        document.getElementById("departmentFilter");

    const statusFilter =
        document.getElementById("statusFilter");

    const employeeForm =
        document.getElementById("employeeForm");

    // Employee permissions
    if (String(currentRole || "").toLowerCase() === "employee") {

        if (addButton) addButton.style.display = "none";
        if (saveButton) saveButton.style.display = "none";
        if (cancelButton) cancelButton.style.display = "none";
        if (searchInput) searchInput.style.display = "none";
        if (departmentFilter) departmentFilter.style.display = "none";
        if (statusFilter) statusFilter.style.display = "none";

        return;
    }

    // Open and close Employee form
    if (addButton && employeeForm) {

        // Prevent duplicate click handlers if setup runs again
        const newAddButton = addButton.cloneNode(true);
        addButton.parentNode.replaceChild(newAddButton, addButton);

        newAddButton.type = "button";
        newAddButton.textContent = "+ Add Employee";

        newAddButton.addEventListener("click", function (event) {

            event.preventDefault();

            const isClosed =
                window.getComputedStyle(employeeForm).display === "none";

            if (isClosed) {

                resetEmployeeForm();

                employeeForm.style.display = "block";

                newAddButton.textContent = "− Close Employee Form";

            } else {

                employeeForm.style.display = "none";

                newAddButton.textContent = "+ Add Employee";
            }
        });
    }

    
    // Save Employee button
    if (saveButton) {
        saveButton.type = "button";

        saveButton.addEventListener("click", function (event) {
            event.preventDefault();
            saveEmployee();
        });
    }

    // Employee search and filters
    if (searchInput) {
        searchInput.addEventListener("input", renderEmployees);
    }

    if (departmentFilter) {
        departmentFilter.addEventListener("change", renderEmployees);
    }

    if (statusFilter) {
        statusFilter.addEventListener("change", renderEmployees);
    }

}

     /* =====================================================
        ADD EMPLOYEE
     ===================================================== */
     
const addButton = document.getElementById("addEmployeeButton");

if (addButton) {
    addButton.type = "button";

    addButton.addEventListener("click", function (event) {
        event.preventDefault();

        const form = document.getElementById("employeeForm");

        if (!form) {
            console.error("Employee form not found.");
            return;
        }

        const isHidden =
            window.getComputedStyle(form).display === "none";

        if (isHidden) {
            resetEmployeeForm();
            form.style.display = "block";
            addButton.textContent = "− Close Employee Form";
        } else {
            form.style.display = "none";
            addButton.textContent = "+ Add Employee";
        }
    });
}



     /* =====================================================
        SAVE EMPLOYEE
     ===================================================== */

    
// const saveButton = document.getElementById("saveEmployeeButton");

// if (saveButton) {
//     saveButton.type = "button";

//     saveButton.addEventListener("click", function (event) {
//         event.preventDefault();
//         saveEmployee();
//     });
// }


     /* =====================================================
        CANCEL
     ===================================================== */


const cancelButton = document.getElementById("cancelEmployeeButton");

if (cancelButton) {
    cancelButton.type = "button";

    cancelButton.addEventListener("click", function (event) {
        event.preventDefault();
        resetEmployeeForm();
    });
}


     /* =====================================================
        SEARCH
     ===================================================== */

const searchInput = document.getElementById("searchEmployee");

if (searchInput) {
    searchInput.addEventListener("input", function () {
        renderEmployees();
    });
}



     /* =====================================================
        DEPARTMENT FILTER
     ===================================================== */

     if (departmentFilter) {

         departmentFilter.addEventListener(
             "change",
             function () {

                 renderEmployees();
             }
         );
     }


     /* =====================================================
        STATUS FILTER
     ===================================================== */

     if (statusFilter) {

         statusFilter.addEventListener(
             "change",
             function () {

                 renderEmployees();
             }
         ); 
     }


/* =========================================================
   LOAD EMPLOYEES
========================================================= */

async function loadEmployees() {

    try {

        const result =
            await apiRequest("/employees");


        employees =
            Array.isArray(result)
                ? result
                : [];


        renderEmployees();

        updateAttendanceEmployeeDropdown();
        updateLeaveEmployeeDropdown();
        populateEmployeeDropdowns();
        populateDepartmentFilter();

    }
    catch (error) {

        console.error(
            "Unable to load employees:",
            error
        );
    }
}



/* =========================================================
   LOAD USER ACCOUNTS
========================================================= */

async function loadUserAccounts() {

    try {

        const result = await apiRequest("/users");

        console.log("User accounts API response:", result);

        const users = Array.isArray(result) ? result : [];

        const tableBody = document.getElementById("userTableBody");

        if (!tableBody) {
            console.error("userTableBody not found");
            return;
        }

        tableBody.innerHTML = "";

        if (users.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align:center;">
                        No user accounts found.
                    </td>
                </tr>
            `;
            return;
        }

        users.forEach((user, index) => {

            const row = document.createElement("tr");

            row.innerHTML = `
                
                <td>${index + 1}</td>
                <td>${escapeHTML(user.username || "-")}</td>
                <td>${escapeHTML(user.role || "-")}</td>
                <td>${user.role === "admin" || 
                    user.role === "management" ? "000" : escapeHTML(user.employee_id || "-")}</td>
<td>${user.role === "admin" || user.role === "management" ? escapeHTML(user.username || "-") : escapeHTML(user.employee_name || "-")}</td>
                <td>
                    <button type="button"
                        onclick="editUserAccount(${Number(user.id)})">
                        Edit
                    </button>

                    <button type="button"
                        onclick="changeUserPassword(${Number(user.id)})">
                        Change Password
                    </button>

                    <button type="button"
                        onclick="deleteUserAccount(${Number(user.id)})">
                        Delete
                    </button>
                </td>
            `;

            tableBody.appendChild(row);
        });

    } catch (error) {

        console.error("Failed to load user accounts:", error);

    }
}


 /* =========================================================
    RENDER EMPLOYEES
 ========================================================= */

 function renderEmployees() {

     const tableBody =
         document.getElementById("employeeTableBody");


     if (!tableBody) {
         return;
     }


     const searchInput =
         document.getElementById("searchEmployee");

     const departmentFilter =
         document.getElementById("departmentFilter");

     const statusFilter =
         document.getElementById("statusFilter");


     const search =
         searchInput
             ? searchInput.value.trim().toLowerCase()
             : "";


     const department =
         departmentFilter
             ? departmentFilter.value
             : "all";


     const status =
         statusFilter
             ? statusFilter.value
             : "all";


     const filteredEmployees =
         employees.filter(employee => {

             const matchesSearch =
                 !search ||
                 String(employee.name || "")
                     .toLowerCase()
                     .includes(search) ||
                 String(employee.department || "")
                     .toLowerCase()
                     .includes(search) ||
                 String(employee.position || "")
                     .toLowerCase()
                     .includes(search) ||
                 String(employee.email || "")
                     .toLowerCase()
                     .includes(search);


             const matchesDepartment =
                 department === "all" ||
                 String(employee.department || "") === department;


             const matchesStatus =
                 status === "all" ||
                 String(employee.status || "") === status;


             return (
                 matchesSearch &&
                 matchesDepartment &&
                 matchesStatus
             );
         });


     tableBody.innerHTML = "";


     if (filteredEmployees.length === 0) {

         tableBody.innerHTML = `
             <tr>
                 <td colspan="7" style="text-align:center;">
                     No employees found.
                 </td>
             </tr>
         `;

         return;
     }


     filteredEmployees.forEach(employee => {

         const row =
             document.createElement("tr");


         /*
             IMPORTANT:
             Employee IDs are strings such as EMP001.
             Do NOT use Number(employee.id).
         */

         const employeeId =
             String(employee.id || "");


         let actionButtons = "";


         /* =================================================
            ADMIN / HR
         ================================================= */

        //  if (
        //      currentRole === "admin" ||
        //      currentRole === "hr"       
             
        //  ) {
         if(
            currentRole === "admin" ||
            currentRole === "hr" ||
            currentRole === "management"
        ) {

             actionButtons = `
                 <button
                     type="button"
                     onclick="viewEmployee('${escapeJS(employeeId)}')"
                 >
                     View
                 </button>

                 <button
                     type="button"
                     onclick="editEmployee('${escapeJS(employeeId)}')"
                 >
                     Edit
                 </button>

                 <button
                     type="button"
                     onclick="deleteEmployee('${escapeJS(employeeId)}')"
                 >
                     Delete
                 </button>
             `;
         }


         /* =================================================
            EMPLOYEE
         ================================================= */

         else if (currentRole === "employee") {

             const loggedInEmployeeId =
                 String(currentUser.employee_id || "");


             if (employeeId === loggedInEmployeeId) {

                 actionButtons = `
                     <button
                         type="button"
                         onclick="viewEmployee('${escapeJS(employeeId)}')"
                     >
                         View
                     </button>

                     <button
                         type="button"
                         onclick="editEmployee('${escapeJS(employeeId)}')"
                     >
                         Edit
                     </button>
                 `;
             }
         }


         row.innerHTML = `
             <td>
                 ${escapeHTML(employee.id)}
             </td>

             <td>
                 <strong>
                     ${escapeHTML(employee.name)}
                 </strong>
             </td>

             <td>
                 ${escapeHTML(employee.department)}
             </td>

             <td>
                 ${escapeHTML(employee.position)}
             </td>

             <td>
                 ${escapeHTML(employee.joiningDate || "-")}
             </td>

             <td>
                 ${escapeHTML(employee.status || "-")}
             </td>

             <td>
                 ${actionButtons}
             </td>
         `;


         tableBody.appendChild(row);
     });
 }



/* =========================================================
   SAVE EMPLOYEE
========================================================= */

async function saveEmployee() {

    const name =
        document.getElementById("employeeName").value.trim();

    const department =
        document.getElementById("employeeDepartment").value.trim();

    const position =
        document.getElementById("employeePosition").value.trim();

    const email =
        document.getElementById("employeeEmail").value.trim();

    const phone =
        document.getElementById("employeePhone").value.trim();

    const joiningDate =
        document.getElementById("employeeJoiningDate").value;

    const status =
        document.getElementById("employeeStatus").value;

    const photoInput =
        document.getElementById("employeePhoto");


    if (!name) {

        alert("Please enter employee name.");

        return;
    }


    if (!department) {

        alert("Please enter department.");

        return;
    }


    if (!position) {

        alert("Please enter position.");

        return;
    }


    let photo = null;


    if (
        photoInput &&
        photoInput.files &&
        photoInput.files.length > 0
    ) {

        const file =
            photoInput.files[0];


        if (file.size > 2 * 1024 * 1024) {

            alert(
                "Profile photo must be smaller than 2 MB."
            );

            return;
        }


        try {

            photo =
                await readFileAsDataURL(file);

        }
        catch (error) {

            alert(
                "Unable to read profile photo."
            );

            return;
        }
    }


    const employeeData = {

        name: name,

        department: department,

        position: position,

        email: email,

        phone: phone,

        joiningDate: joiningDate,

        status: status,

        photo: photo
    };


    try {

        if (editingEmployeeId !== null) {

            const id =
                String(editingEmployeeId);


            await apiRequest(
                `/employees/${encodeURIComponent(id)}`,
                "PUT",
                employeeData
            );


            alert(
                "Employee updated successfully."
            );

        }
        else {

            await apiRequest(
                "/employees",
                "POST",
                employeeData
            );


            alert(
                "Employee added successfully."
            );
        }


        resetEmployeeForm();


        await loadEmployees();

        await loadDepartments();

        await loadDashboard();

    }
    catch (error) {

        alert(
            error.message ||
            "Unable to save employee."
        );
    }
}


/* =========================================================
   EDIT EMPLOYEE
========================================================= */

function editEmployee(employeeId) {

    const id =
        String(employeeId);


    const employee =
        employees.find(
            item =>
                String(item.id) === id
        );


    if (!employee) {

        alert("Employee not found.");

        return;
    }


    editingEmployeeId =
        id;


    const name =
        document.getElementById("employeeName");

    if (name) {
        name.value =
            employee.name || "";
    }


    const department =
        document.getElementById("employeeDepartment");

    if (department) {
        department.value =
            employee.department || "";
    }


    const position =
        document.getElementById("employeePosition");

    if (position) {
        position.value =
            employee.position || "";
    }


    const email =
        document.getElementById("employeeEmail");

    if (email) {
        email.value =
            employee.email || "";
    }


    const phone =
        document.getElementById("employeePhone");

    if (phone) {
        phone.value =
            employee.phone || "";
    }


    const joiningDate =
        document.getElementById("employeeJoiningDate");

    if (joiningDate) {
        joiningDate.value =
            employee.joiningDate || "";
    }


    const status =
        document.getElementById("employeeStatus");

    if (status) {
        status.value =
            employee.status || "Active";
    }


    const photo =
        document.getElementById("employeePhoto");

    if (photo) {
        photo.value = "";
    }


    const title =
        document.getElementById(
            "employeeFormTitle"
        );


    if (title) {

        title.textContent =
            "Edit Employee";
    }


    const saveButton =
        document.getElementById(
            "saveEmployeeButton"
        );


    if (saveButton) {

        saveButton.textContent =
            "Update Employee";
    }


    const form =
        document.getElementById(
            "employeeForm"
        );


    if (form) {

        form.style.display =
            "block";
    }


    showSection(
        "employeeSection"
    );
}


/* =========================================================
   DELETE EMPLOYEE
========================================================= */

async function deleteEmployee(employeeId) {

    const id =
        String(employeeId);


    const employee =
        employees.find(
            item =>
                String(item.id) === id
        );


    if (!employee) {

        alert("Employee not found.");

        return;
    }


    const confirmed =
        confirm(
            `Delete employee "${employee.name}"?`
        );


    if (!confirmed) {
        return;
    }


    try {

        await apiRequest(
            `/employees/${encodeURIComponent(id)}`,
            "DELETE"
        );


        alert(
            "Employee deleted successfully."
        );


        await loadEmployees();

        await loadDepartments();

        await loadAttendance();

        await loadLeaves();

        await loadDashboard();

    }
    catch (error) {

        alert(
            error.message ||
            "Unable to delete employee."
        );
    }
}


/* =========================================================
   RESET EMPLOYEE FORM
========================================================= */

function resetEmployeeForm() {

    editingEmployeeId = null;


    const fields = [

        "employeeName",

        "employeeDepartment",

        "employeePosition",

        "employeeEmail",

        "employeePhone",

        "employeeJoiningDate"
    ];


    fields.forEach(id => {

        const element =
            document.getElementById(id);


        if (element) {

            element.value = "";
        }
    });


    const status =
        document.getElementById(
            "employeeStatus"
        );


    if (status) {

        status.value =
            "Active";
    }


    const photo =
        document.getElementById(
            "employeePhoto"
        );


    if (photo) {

        photo.value =
            "";
    }


    const title =
        document.getElementById(
            "employeeFormTitle"
        );


    if (title) {

        title.textContent =
            "Add New Employee";
    }


    const saveButton =
        document.getElementById(
            "saveEmployeeButton"
        );


    if (saveButton) {

        saveButton.textContent =
            "Save Employee";
    }


    const form =
        document.getElementById(
            "employeeForm"
        );


    if (form) {

        form.style.display =
            "none";
    }
}


/* =========================================================
   EMPLOYEE PROFILE
========================================================= */

function viewEmployee(employeeId) {

    const id =
        String(employeeId);


    const employee =
        employees.find(
            item =>
                String(item.id) === id
        );


    if (!employee) {

        alert("Employee not found.");

        return;
    }


    setText(
        "profileID",
        employee.id
    );


    setText(
        "profileName",
        employee.name
    );


    setText(
        "profileDepartment",
        employee.department
    );


    setText(
        "profilePosition",
        employee.position
    );


    setText(
        "profileEmail",
        employee.email || "-"
    );


    setText(
        "profilePhone",
        employee.phone || "-"
    );


    setText(
        "profileJoiningDate",
        employee.joiningDate || "-"
    );


    setText(
        "profileStatus",
        employee.status || "-"
    );


    const profilePhoto =
        document.getElementById(
            "profilePhoto"
        );


    const profileInitials =
        document.getElementById(
            "profileInitials"
        );


    if (employee.photo) {

        if (profilePhoto) {

            profilePhoto.src =
                employee.photo;

            profilePhoto.style.display =
                "block";
        }


        if (profileInitials) {

            profileInitials.style.display =
                "none";
        }

    }
    else {

        if (profilePhoto) {

            profilePhoto.style.display =
                "none";
        }


        if (profileInitials) {

            profileInitials.textContent =
                getInitials(employee.name);

            profileInitials.style.display =
                "flex";
        }
    }


    const modal =
        document.getElementById(
            "employeeProfileModal"
        );
        
    
        if (modal) {

    modal.style.display =
        "flex";

    loadEmployeeProfileDetails(
        employee.id
    );
}

}


/* =========================================================
   PROFILE EVENTS
========================================================= */

function setupProfileEvents() {

    const closeButton =
        document.getElementById(
            "closeProfileButton"
        );


    const closeButton2 =
        document.getElementById(
            "closeProfileButton2"
        );


    if (closeButton) {

        closeButton.type =
            "button";


        closeButton.addEventListener(
            "click",
            closeEmployeeProfile
        );
    }


    if (closeButton2) {

        closeButton2.type =
            "button";


        closeButton2.addEventListener(
            "click",
            closeEmployeeProfile
        );
    }


    const modal =
        document.getElementById(
            "employeeProfileModal"
        );


    if (modal) {

        modal.addEventListener(
            "click",
            function (event) {

                if (event.target === modal) {

                    closeEmployeeProfile();
                }
            }
        );
    }
}


/* =========================================================
   CLOSE PROFILE
========================================================= */

function closeEmployeeProfile() {

    const modal =
        document.getElementById(
            "employeeProfileModal"
        );


    if (modal) {

        modal.style.display =
            "none";
    }
}


/* =========================================================
   ATTENDANCE EVENTS
========================================================= */

function setupAttendanceEvents() {

    const addButton =
        document.getElementById(
            "addAttendanceButton"
        );

    const attendanceForm =
        document.getElementById(
            "attendanceForm"
        );

    const saveButton =
        document.getElementById(
            "saveAttendanceButton"
        );

    const clearButton =
        document.getElementById(
            "clearAttendanceButton"
        );


    /* =================================================
       INITIAL ATTENDANCE FORM STATE
    ================================================== */

    if (attendanceForm) {

        attendanceForm.style.setProperty(
            "display",
            "none",
            "important"
        );
    }

    if (addButton) {

        addButton.textContent =
            "+ Mark Attendance";
    }


    /* =================================================
       SHOW / HIDE ATTENDANCE FORM
    ================================================== */

    if (addButton && attendanceForm) {

        addButton.addEventListener(
            "click",
            function () {

                const isHidden =
                    window.getComputedStyle(
                        attendanceForm
                    ).display === "none";

                if (isHidden) {

                    attendanceForm.style.setProperty(
                        "display",
                        "block",
                        "important"
                    );

                    addButton.textContent =
                        "− Close Attendance Form";

                }
                else {

                    attendanceForm.style.setProperty(
                        "display",
                        "none",
                        "important"
                    );

                    addButton.textContent =
                        "+ Mark Attendance";
                }

            }
        );
    }


    /* =================================================
       SAVE ATTENDANCE
    ================================================== */

    if (saveButton) {

        saveButton.type =
            "button";

        saveButton.addEventListener(
            "click",
            function (event) {

                event.preventDefault();

                saveAttendance();
            }
        );
    }


    /* =================================================
       CLEAR ATTENDANCE
    ================================================== */

    if (clearButton) {

        clearButton.type =
            "button";

        clearButton.addEventListener(
            "click",
            function (event) {

                event.preventDefault();

                resetAttendanceForm();
            }
        );
    }
}


/* =========================================================
   LOAD ATTENDANCE
   UPDATED
========================================================= */

async function loadAttendance() {

    const tableBody =
        document.getElementById(
            "attendanceTableBody"
        );  


    try {

        const result =
            await apiRequest(
                "/attendance"
            );


        /*
            DEBUG:
            Shows exactly what Flask sends.
        */

        console.log(
            "Attendance API response:",
            result
        );


        if (Array.isArray(result)) {

            attendanceRecords =
                result;

        }
        else if (
            result &&
            Array.isArray(result.attendance)
        ) {

            attendanceRecords =
                result.attendance;

        }
        else {

            attendanceRecords = [];
        }


        renderAttendance();

        updateAttendanceSummary();

    }
    catch (error) {

        console.error(
            "Unable to load attendance:",
            error
        );


        attendanceRecords = [];


        if (tableBody) {

            tableBody.innerHTML = `
                <tr>
                    <td
                        colspan="7"
                        style="
                            text-align:center;
                            color:red;
                        "
                    >
                        Unable to load attendance.
                        <br>
                        ${escapeHTML(error.message)}
                    </td>
                </tr>
            `;
        }


        updateAttendanceSummary();
    }
}


/* =========================================================
   UPDATE ATTENDANCE EMPLOYEE DROPDOWN
========================================================= */

function updateAttendanceEmployeeDropdown() {

    const select =
        document.getElementById(
            "attendanceEmployee"
        );


    if (!select) {
        return;
    }


    const currentValue =
        select.value;


    select.innerHTML = `
        <option value="">
            Select Employee
        </option>
    `;


    employees.forEach(employee => {

        const option =
            document.createElement(
                "option"
            );


        option.value =
            String(employee.id);


        option.textContent =
            `${employee.id} - ${employee.name}`;


        select.appendChild(option);
    });


    if (
        currentValue &&
        employees.some(
            employee =>
                String(employee.id) ===
                String(currentValue)
        )
    ) {

        select.value =
            currentValue;
    }
}


/* =========================================================
   SAVE ATTENDANCE
========================================================= */

async function saveAttendance() {

    const employeeSelect =
        document.getElementById("attendanceEmployee");

    const dateInput =
        document.getElementById("attendanceDate");

    const statusInput =
        document.getElementById("attendanceStatus");

    const checkInInput =
        document.getElementById("attendanceCheckIn");

    const checkOutInput =
        document.getElementById("attendanceCheckOut");

    const remarksInput =
        document.getElementById("attendanceRemarks");


    if (!employeeSelect ||
        !dateInput ||
        !statusInput ||
        !checkInInput ||
        !checkOutInput ||
        !remarksInput) {

        alert("Attendance form elements were not found.");
        return;
    }


    const employeeId =
        String(employeeSelect.value || "").trim();

    const date =
        String(dateInput.value || "").trim();

    const status =
        String(statusInput.value || "").trim();

    const checkIn =
        String(checkInInput.value || "").trim();

    const checkOut =
        String(checkOutInput.value || "").trim();

    const remarks =
        String(remarksInput.value || "").trim();


    /* -------------------------------------------------------
       VALIDATION
    ------------------------------------------------------- */

    if (!employeeId) {

        alert("Please select an employee.");
        return;
    }


    if (!date) {

        alert("Please select attendance date.");
        return;
    }


    if (!status) {

        alert("Please select attendance status.");
        return;
    }


    /* -------------------------------------------------------
       VERIFY EMPLOYEE EXISTS
    ------------------------------------------------------- */

    const employeeExists =
        employees.some(
            employee =>
                String(employee.id) === employeeId
        );


    if (!employeeExists) {

        alert(
            "Selected employee was not found. " +
            "Please refresh the employee list and try again."
        );

        await loadEmployees();

        return;
    }


    /* -------------------------------------------------------
       ATTENDANCE DATA
    ------------------------------------------------------- */

    const attendanceData = {

        employeeId: employeeId,

        date: date,

        status: status,

        checkIn: checkIn,

        checkOut: checkOut,

        remarks: remarks
    };


    try {

        /* ---------------------------------------------------
           UPDATE EXISTING RECORD
        --------------------------------------------------- */

        if (editingAttendanceId !== null) {

            await apiRequest(
                `/attendance/${Number(editingAttendanceId)}`,
                "PUT",
                {
                    status: status,
                    checkIn: checkIn,
                    checkOut: checkOut,
                    remarks: remarks
                }
            );


            alert(
                "Attendance updated successfully."
            );
        }


        /* ---------------------------------------------------
           ADD NEW RECORD
        --------------------------------------------------- */

        else {

            await apiRequest(
                "/attendance",
                "POST",
                attendanceData
            );


            alert(
                "Attendance marked successfully."
            );
        }


        /* ---------------------------------------------------
           RESET FORM
        --------------------------------------------------- */

        resetAttendanceForm();


        /* ---------------------------------------------------
           RELOAD ATTENDANCE
        --------------------------------------------------- */

        await loadAttendance();


        /* ---------------------------------------------------
           UPDATE DASHBOARD
        --------------------------------------------------- */

        await loadDashboard();

    }
    catch (error) {

        console.error(
            "Attendance save error:",
            error
        );


        alert(
            error.message ||
            "Unable to save attendance."
        );
    }
}



/* =========================================================
   RENDER ATTENDANCE
   UPDATED
========================================================= */

function renderAttendance() {

    const tableBody =
        document.getElementById(
            "attendanceTableBody"
        );


    if (!tableBody) {
        return;
    }


    tableBody.innerHTML = "";


    if (
        !Array.isArray(attendanceRecords) ||
        attendanceRecords.length === 0
    ) {

        tableBody.innerHTML = `
            <tr>
                <td
                    colspan="7"
                    style="text-align:center;"
                >
                    No attendance records found.
                </td>
            </tr>
        `;

        return;
    }


    attendanceRecords.forEach(record => {

        const row =
            document.createElement("tr");


        const attendanceId =
            Number(record.id);


        row.innerHTML = `
            <td>
                ${escapeHTML(
                    record.employee_id || "-"
                )}
            </td>

            <td>
                ${escapeHTML(
                    record.employee_name ||
                    "Unknown Employee"
                )}
            </td>

            <td>
                ${escapeHTML(
                    record.date || "-"
                )}
            </td>

            <td>
                ${escapeHTML(
                    record.status || "-"
                )}
            </td>

            <td>
                ${escapeHTML(
                    record.check_in || "-"
                )}
            </td>

            <td>
                ${escapeHTML(
                    record.check_out || "-"
                )}
            </td>

            <td>

                <button
                    type="button"
                    onclick="
                        editAttendance(${attendanceId})
                    "
                >
                    Edit
                </button>

                <button
                    type="button"
                    onclick="
                        deleteAttendance(${attendanceId})
                    "
                >
                    Delete
                </button>

            </td>
        `;


        tableBody.appendChild(row);
    });
}



/* =========================================================
   ATTENDANCE SUMMARY
========================================================= */

function updateAttendanceSummary() {

    let present = 0;

    let absent = 0;

    let halfDay = 0;

    let wfh = 0;


    attendanceRecords.forEach(record => {

        const status =
            String(record.status || "")
                .trim()
                .toLowerCase();


        if (status === "present") {

            present++;
        }
        else if (status === "absent") {

            absent++;
        }
        else if (
            status === "half day" ||
            status === "halfday"
        ) {

            halfDay++;
        }
        else if (
            status === "work from home" ||
            status === "wfh"
        ) {

            wfh++;
        }
    });


    setText(
        "presentCount",
        present
    );


    setText(
        "absentCount",
        absent
    );


    setText(
        "halfDayCount",
        halfDay
    );


    setText(
        "wfhCount",
        wfh
    );
}


/* =========================================================
   EDIT ATTENDANCE
========================================================= */

function editAttendance(attendanceId) {

    const record =
        attendanceRecords.find(
            item =>
                Number(item.id) ===
                Number(attendanceId)
        );


    if (!record) {

        alert(
            "Attendance record not found."
        );

        return;
    }


    editingAttendanceId =
        Number(attendanceId);


    const employeeSelect =
        document.getElementById(
            "attendanceEmployee"
        );


    if (employeeSelect) {

        employeeSelect.value =
            String(record.employee_id);
    }


    const date =
        document.getElementById(
            "attendanceDate"
        );


    if (date) {

        date.value =
            record.date || "";
    }


    const status =
        document.getElementById(
            "attendanceStatus"
        );


    if (status) {

        status.value =
            record.status || "Present";
    }


    const checkIn =
        document.getElementById(
            "attendanceCheckIn"
        );


    if (checkIn) {

        checkIn.value =
            record.check_in || "";
    }


    const checkOut =
        document.getElementById(
            "attendanceCheckOut"
        );


    if (checkOut) {

        checkOut.value =
            record.check_out || "";
    }


    const remarks =
        document.getElementById(
            "attendanceRemarks"
        );


    if (remarks) {

        remarks.value =
            record.remarks || "";
    }


    const saveButton =
        document.getElementById(
            "saveAttendanceButton"
        );


    if (saveButton) {

        saveButton.textContent =
            "Update Attendance";
    }


const attendanceForm =
    document.getElementById("attendanceForm");

if (attendanceForm) {
    attendanceForm.style.setProperty(
        "display",
        "block",
        "important"
    );
}

const addAttendanceButton =
    document.getElementById("addAttendanceButton");

if (addAttendanceButton) {
    addAttendanceButton.textContent =
        "− Close Attendance Form";
}

showSection("attendanceSection");

}


/* =========================================================
   DELETE ATTENDANCE
========================================================= */

async function deleteAttendance(attendanceId) {

    const confirmed =
        confirm(
            "Delete this attendance record?"
        );


    if (!confirmed) {
        return;
    }


    try {

        await apiRequest(
            `/attendance/${Number(attendanceId)}`,
            "DELETE"
        );


        alert(
            "Attendance deleted successfully."
        );


        await loadAttendance();
        

        await loadDashboard();

    }
    catch (error) {

        alert(
            error.message ||
            "Unable to delete attendance."
        );
    }
}


/* =========================================================
   RESET ATTENDANCE FORM
========================================================= */

function resetAttendanceForm() {

    editingAttendanceId = null;


    const employee =
        document.getElementById(
            "attendanceEmployee"
        );


    if (employee) {

        employee.value = "";
    }


    const date =
        document.getElementById(
            "attendanceDate"
        );


    if (date) {

        date.value =
            getTodayDate();
    }


    const status =
        document.getElementById(
            "attendanceStatus"
        );


    if (status) {

        status.value =
            "Present";
    }


    const checkIn =
        document.getElementById(
            "attendanceCheckIn"
        );


    if (checkIn) {

        checkIn.value = "";
    }


    const checkOut =
        document.getElementById(
            "attendanceCheckOut"
        );


    if (checkOut) {

        checkOut.value = "";
    }


    const remarks =
        document.getElementById(
            "attendanceRemarks"
        );


    if (remarks) {

        remarks.value = "";
    }


    const saveButton =
        document.getElementById(
            "saveAttendanceButton"
        );


    if (saveButton) {

        saveButton.textContent =
            "Mark Attendance";
    }
}


/* =========================================================
   DEPARTMENT EVENTS
========================================================= */

function setupDepartmentEvents() {

    const addButton =
        document.getElementById(
            "addDepartmentButton"
        );


    const saveButton =
        document.getElementById(
            "saveDepartmentButton"
        );


    const cancelButton =
        document.getElementById(
            "cancelDepartmentButton"
        );


    if (addButton) {

        addButton.type =
            "button";


        addButton.addEventListener(
            "click",
            function (event) {

                event.preventDefault();

                resetDepartmentForm();


                const form =
                    document.getElementById(
                        "departmentForm"
                    );


                if (form) {

                    form.style.display =
                        "block";
                }
            }
        );
    }


    if (saveButton) {

        saveButton.type =
            "button";


        saveButton.addEventListener(
            "click",
            function (event) {

                event.preventDefault();

                saveDepartment();
            }
        );
    }


    if (cancelButton) {

        cancelButton.type =
            "button";


        cancelButton.addEventListener(
            "click",
            function (event) {

                event.preventDefault();

                resetDepartmentForm();
            }
        );
    }
}


/* =========================================================
   LOAD DEPARTMENTS
========================================================= */

async function loadDepartments() {

    try {

        const result =
            await apiRequest(
                "/departments"
            );


        departments =
            Array.isArray(result)
                ? result
                : [];


        renderDepartments();

        populateDepartmentFilter();

    }
    catch (error) {

        console.error(
            "Unable to load departments:",
            error
        );
    }
}


/* =========================================================
   RENDER DEPARTMENTS
========================================================= */

function renderDepartments() {

    const container =
        document.getElementById(
            "departmentContainer"
        );


    if (!container) {
        return;
    }


    container.innerHTML = "";


    if (departments.length === 0) {

        container.innerHTML = `
            <p>
                No departments found.
            </p>
        `;

        return;
    }


    departments.forEach(department => {

        const card =
            document.createElement(
                "div"
            );


        card.className =
            "department-card";


        card.innerHTML = `
            <h3>
                ${escapeHTML(department.name)}
            </h3>

            <p>
                ${escapeHTML(
                    department.description || ""
                )}
            </p>

            <p>
                <strong>
                    Employees:
                </strong>

                ${escapeHTML(
                    department.employee_count ?? 0
                )}
            </p>

            <div>

                <button
                    type="button"
                    onclick="editDepartment(${Number(department.id)})"
                >
                    Edit
                </button>

                <button
                    type="button"
                    onclick="deleteDepartment(${Number(department.id)})"
                >
                    Delete
                </button>

            </div>
        `;


        container.appendChild(card);
    });
}


/* =========================================================
   SAVE DEPARTMENT
========================================================= */

async function saveDepartment() {

    const name =
        document.getElementById(
            "departmentName"
        ).value.trim();


    const description =
        document.getElementById(
            "departmentDescription"
        ).value.trim();


    if (!name) {

        alert(
            "Please enter department name."
        );

        return;
    }


    const departmentData = {

        name: name,

        description: description
    };


    try {

        if (editingDepartmentId !== null) {

            await apiRequest(
                `/departments/${Number(editingDepartmentId)}`,
                "PUT",
                departmentData
            );


            alert(
                "Department updated successfully."
            );

        }
        else {

            await apiRequest(
                "/departments",
                "POST",
                departmentData
            );


            alert(
                "Department added successfully."
            );
        }


        resetDepartmentForm();

        await loadDepartments();

        await loadEmployees();

        await loadDashboard();

    }
    catch (error) {

        alert(
            error.message ||
            "Unable to save department."
        );
    }
}


/* =========================================================
   EDIT DEPARTMENT
========================================================= */

function editDepartment(departmentId) {

    const id =
        Number(departmentId);


    const department =
        departments.find(
            item =>
                Number(item.id) === id
        );


    if (!department) {

        alert(
            "Department not found."
        );

        return;
    }


    editingDepartmentId =
        id;


    const name =
        document.getElementById(
            "departmentName"
        );


    if (name) {

        name.value =
            department.name || "";
    }


    const description =
        document.getElementById(
            "departmentDescription"
        );


    if (description) {

        description.value =
            department.description || "";
    }


    const form =
        document.getElementById(
            "departmentForm"
        );


    if (form) {

        form.style.display =
            "block";
    }


    const saveButton =
        document.getElementById(
            "saveDepartmentButton"
        );


    if (saveButton) {

        saveButton.textContent =
            "Update Department";
    }


    showSection(
        "departmentsSection"
    );
}


/* =========================================================
   DELETE DEPARTMENT
========================================================= */

async function deleteDepartment(departmentId) {

    const id =
        Number(departmentId);


    const department =
        departments.find(
            item =>
                Number(item.id) === id
        );


    if (!department) {

        alert(
            "Department not found."
        );

        return;
    }


    const confirmed =
        confirm(
            `Delete department "${department.name}"?`
        );


    if (!confirmed) {
        return;
    }


    try {

        await apiRequest(
            `/departments/${id}`,
            "DELETE"
        );


        alert(
            "Department deleted successfully."
        );


        await loadDepartments();

        await loadEmployees();

        await loadDashboard();

    }
    catch (error) {

        alert(
            error.message ||
            "Unable to delete department."
        );
    }
}


/* =========================================================
   RESET DEPARTMENT FORM
========================================================= */

function resetDepartmentForm() {

    editingDepartmentId = null;


    const name =
        document.getElementById(
            "departmentName"
        );


    const description =
        document.getElementById(
            "departmentDescription"
        );


    if (name) {

        name.value = "";
    }


    if (description) {

        description.value = "";
    }


    const saveButton =
        document.getElementById(
            "saveDepartmentButton"
        );


    if (saveButton) {

        saveButton.textContent =
            "Save Department";
    }


    const form =
        document.getElementById(
            "departmentForm"
        );


    if (form) {

        form.style.display =
            "none";
    }
}


/* =========================================================
   LEAVE EVENTS
========================================================= */

function setupLeaveEvents() {

    const saveButton =
        document.getElementById(
            "saveLeaveButton"
        );


    const clearButton =
        document.getElementById(
            "clearLeaveButton"
        );


    if (saveButton) {

        saveButton.type =
            "button";


        saveButton.addEventListener(
            "click",
            function (event) {

                event.preventDefault();

                saveLeave();
            }
        );
    }


    if (clearButton) {

        clearButton.type =
            "button";


        clearButton.addEventListener(
            "click",
            function (event) {

                event.preventDefault();

                resetLeaveForm();
            }
        );
    }
}


/* =========================================================
   LOAD LEAVES
========================================================= */


async function loadLeaves() {
    try {
        const result = await apiRequest("/leaves");

        const records = Array.isArray(result) ? result : [];

        leaveRecords = records.map(record => {
            const employee = employees.find(item =>
                String(item.id || "").trim() ===
                String(record.employee_id || "").trim()
            );

            return {
                ...record,
                employee_name:
                    record.employee_name ||
                    (employee ? employee.name : null) ||
                    "-"
            };
        });

        renderLeaves();
        renderLeaveCalendar();

    } catch (error) {
        console.error("Unable to load leaves:", error);
    }
}


/* =========================================================
   MONTHLY LEAVE CALENDAR
========================================================= */

let leaveCalendarViewDate = new Date(
    new Date().getFullYear(),
    new Date().getMonth(),
    1
);

let leaveCalendarSelectedDateKey = "";



/* =========================================================
   KARNATAKA STATE GOVERNMENT HOLIDAYS — 2026
   Gazetted holidays; separate from employee leave records
========================================================= */

const karnatakaGovernmentHolidays2026 = [
    {
        date: "2026-01-15",
        name: "Makara Sankranti"
    },
    {
        date: "2026-01-26",
        name: "Republic Day"
    },
    {
        date: "2026-02-15",
        name: "Maha Shivaratri"
    },
    {
        date: "2026-03-19",
        name: "Ugadi Festival"
    },
    {
        date: "2026-03-21",
        name: "Khutub-E-Ramzan"
    },
    {
        date: "2026-03-31",
        name: "Mahaveera Jayanthi"
    },
    {
        date: "2026-04-03",
        name: "Good Friday"
    },
    {
        date: "2026-04-14",
        name: "Dr. B. R. Ambedkar Jayanthi"
    },
    {
        date: "2026-04-20",
        name: "Basava Jayanthi / Akshaya Tritiya"
    },
    {
        date: "2026-05-01",
        name: "May Day"
    },
    {
        date: "2026-05-28",
        name: "Bakrid"
    },
    {
        date: "2026-06-26",
        name: "Last Day of Moharam"
    },
    {
        date: "2026-08-15",
        name: "Independence Day"
    },
    {
        date: "2026-08-26",
        name: "Eid-Milad"
    },
    {
        date: "2026-09-14",
        name: "Varasiddhi Vinayaka Vrata"
    },
    {
        date: "2026-10-02",
        name: "Gandhi Jayanthi"
    },
    {
        date: "2026-10-10",
        name: "Mahalaya Amavasye"
    },
    {
        date: "2026-10-20",
        name: "Mahanavami / Ayudha Pooja"
    },
    {
        date: "2026-10-21",
        name: "Vijayadasami"
    },
    {
        date: "2026-10-25",
        name: "Maharshi Valmiki Jayanthi"
    },
    {
        date: "2026-11-01",
        name: "Kannada Rajyothsava"
    },
    {
        date: "2026-11-10",
        name: "Balipadyami / Deepavali"
    },
    {
        date: "2026-11-27",
        name: "Kanakadasa Jayanthi"
    },
    {
        date: "2026-12-25",
        name: "Christmas Day"
    }
];



/* CONVERT A DATE VALUE INTO A LOCAL DATE */

function getLeaveCalendarDate(value) {

    const match = String(value || "")
        .slice(0, 10)
        .match(/^(\d{4})-(\d{2})-(\d{2})$/);

    if (!match) {
        return null;
    }

    const date = new Date(
        Number(match[1]),
        Number(match[2]) - 1,
        Number(match[3])
    );

    if (
        date.getFullYear() !== Number(match[1]) ||
        date.getMonth() !== Number(match[2]) - 1 ||
        date.getDate() !== Number(match[3])
    ) {
        return null;
    }

    return date;
}


/* FORMAT DATE AS YYYY-MM-DD */

function getLeaveCalendarDateKey(date) {

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}


/* GET LEAVE DATE RANGE */

function getLeaveCalendarRange(record) {

    const fromDate = getLeaveCalendarDate(
        record.from_date || record.fromDate || record.from
    );

    const toDate = getLeaveCalendarDate(
        record.to_date || record.toDate || record.to
    );

    if (!fromDate || !toDate || fromDate > toDate) {
        return null;
    }

    return {
        from: getLeaveCalendarDateKey(fromDate),
        to: getLeaveCalendarDateKey(toDate)
    };
}


/* GET ALL LEAVES COVERING A PARTICULAR DATE */

function getLeaveCalendarRecordsForDate(dateKey) {

    const records = Array.isArray(leaveRecords)
        ? leaveRecords
        : [];

    return records.filter(record => {

        const range = getLeaveCalendarRange(record);

        return range &&
            range.from <= dateKey &&
            dateKey <= range.to;

    });
}


/* MAP EXISTING LEAVE STATUSES TO CALENDAR COLORS */

function getLeaveCalendarStatusClass(statusValue) {

    const status = String(statusValue || "Pending")
        .trim()
        .toLowerCase()
        .replace(/[_-]/g, " ");

    if (
        status.includes("cancel")
    ) {
        return "cancelled";
    }

    if (
        status.includes("reject") ||
        status.includes("declin") ||
        status.includes("not approved")
    ) {
        return "rejected";
    }

    if (status.includes("approv")) {
        return "approved";
    }

    if (status.includes("pending")) {
        return "pending";
    }

    return "other";
}


/* RENDER SELECTED DATE DETAILS */

/* =========================================================
   RENDER SELECTED DATE DETAILS
========================================================= */

function renderLeaveCalendarDetails(dateKey) {

    const details = document.getElementById(
        "leaveCalendarDetails"
    );

    if (!details) {
        return;
    }

    /* CLEAR PREVIOUS DETAILS */
    details.replaceChildren();

    /* CHECK WHETHER A DATE IS SELECTED */
    if (!dateKey) {

        const message = document.createElement("p");

        message.textContent =
            "Select a date to view leave details.";

        details.appendChild(message);

        return;
    }

    /* DISPLAY SELECTED DATE */
    const selectedDate = getLeaveCalendarDate(dateKey);

    const heading = document.createElement("h4");

    heading.textContent = selectedDate
        ? selectedDate.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric"
        })
        : dateKey;

    details.appendChild(heading);

    /* GET EMPLOYEE LEAVE RECORDS */
    const records = getLeaveCalendarRecordsForDate(dateKey);

    /* CHECK KARNATAKA GOVERNMENT HOLIDAYS */
    const holiday = karnatakaGovernmentHolidays2026.find(
        item => item.date === dateKey
    );

    /* DISPLAY GOVERNMENT HOLIDAY */
    if (holiday) {

        const holidayInfo = document.createElement("p");

        holidayInfo.className =
            "leave-calendar-event holiday";

        holidayInfo.textContent =
            `★ Government Holiday: ${holiday.name}`;

        details.appendChild(holidayInfo);
    }

    /* HANDLE DATES WITHOUT EMPLOYEE LEAVES */
    if (records.length === 0) {

        const message = document.createElement("p");

        message.textContent = holiday
            ? "No employee leave records for this date."
            : "No leave records for this date.";

        details.appendChild(message);

        return;
    }

    /* DISPLAY EMPLOYEE LEAVE DETAILS */
    records.forEach(record => {

        const name =
            record.employee_name ||
            record.employee_id ||
            record.employeeId ||
            "Employee";

        const employeeId =
            record.employee_id ||
            record.employeeId ||
            "";

        const type =
            record.leave_type ||
            record.leaveType ||
            "Leave";

        const status = record.status || "Pending";

        const range = getLeaveCalendarRange(record);

        /* EMPLOYEE LEAVE ENTRY */
        const entry = document.createElement("p");

        entry.textContent =
            `${name}` +
            (employeeId ? ` (${employeeId})` : "") +
            ` — ${type} | ${status}` +
            (range ? ` | ${range.from} to ${range.to}` : "");

        details.appendChild(entry);

        /* DISPLAY LEAVE REASON */
        if (record.reason) {

            const reason = document.createElement("p");

            reason.textContent =
                `Reason: ${record.reason}`;

            details.appendChild(reason);
        }

    });

}

/* RENDER MONTHLY CALENDAR */

function renderLeaveCalendar() {

    const grid = document.getElementById(
        "leaveCalendarGrid"
    );

    const monthLabel = document.getElementById(
        "leaveCalendarMonth"
    );

    if (!grid || !monthLabel) {
        return;
    }

    grid.replaceChildren();

    monthLabel.textContent =
        leaveCalendarViewDate.toLocaleDateString("en-IN", {
            month: "long",
            year: "numeric"
        });

    const year = leaveCalendarViewDate.getFullYear();
    const month = leaveCalendarViewDate.getMonth();

    const weekdays = [
        "Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"
    ];

    weekdays.forEach(day => {

        const heading = document.createElement("div");

        heading.className = "leave-calendar-weekday";
        heading.textContent = day;

        grid.appendChild(heading);

    });

    const firstDay = new Date(year, month, 1);

    const calendarStart = new Date(
        year,
        month,
        1 - firstDay.getDay()
    );

    const todayKey = getLeaveCalendarDateKey(new Date());

    /* SIX WEEKS, INCLUDING NEIGHBORING MONTH DAYS */

    for (let i = 0; i < 42; i++) {

        const cellDate = new Date(
            calendarStart.getFullYear(),
            calendarStart.getMonth(),
            calendarStart.getDate() + i
        );

        const dateKey = getLeaveCalendarDateKey(cellDate);

        const dayButton = document.createElement("button");

        dayButton.type = "button";

        const classes = ["leave-calendar-day"];

        if (cellDate.getMonth() !== month) {
            classes.push("outside-month");
        }

        if (dateKey === todayKey) {
            classes.push("today");
        }

        if (dateKey === leaveCalendarSelectedDateKey) {
            classes.push("selected");
        }

        dayButton.className = classes.join(" ");

        dayButton.setAttribute(
            "aria-label",
            cellDate.toLocaleDateString("en-IN", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric"
            })
        );

        const number = document.createElement("span");

        number.className = "leave-calendar-day-number";
        number.textContent = cellDate.getDate();

        dayButton.appendChild(number);

        const dayRecords =
            getLeaveCalendarRecordsForDate(dateKey);

        /* SHOW UP TO TWO LEAVE LABELS PER DAY */

        dayRecords.slice(0, 2).forEach(record => {

            const event = document.createElement("span");

            const status = record.status || "Pending";

            const statusClass =
                getLeaveCalendarStatusClass(status);

            const name =
                record.employee_name ||
                record.employee_id ||
                record.employeeId ||
                "Employee";

            const type =
                record.leave_type ||
                record.leaveType ||
                "Leave";

            event.className =
                `leave-calendar-event ${statusClass}`;

            event.textContent = `${name} · ${type}`;

            event.title = `${name} — ${type} — ${status}`;

            dayButton.appendChild(event);

        });

        if (dayRecords.length > 2) {

            const more = document.createElement("span");

            more.className = "leave-calendar-event";

            more.textContent =
                `+ ${dayRecords.length - 2} more`;

            dayButton.appendChild(more);
        }


/* SHOW KARNATAKA GOVERNMENT HOLIDAYS */

const holiday = karnatakaGovernmentHolidays2026.find(
    item => item.date === dateKey
);

if (holiday) {

    const holidayEvent = document.createElement("span");

    holidayEvent.className = "leave-calendar-event holiday";

    holidayEvent.textContent = `★ ${holiday.name}`;

    holidayEvent.title = holiday.name;

    dayButton.appendChild(holidayEvent);

}


dayButton.addEventListener("click", () => {

    leaveCalendarSelectedDateKey = dateKey;

    // Switch to the month clicked by the user
    if (
        cellDate.getMonth() !== leaveCalendarViewDate.getMonth() ||
        cellDate.getFullYear() !== leaveCalendarViewDate.getFullYear()
    ) {
        leaveCalendarViewDate = new Date(
            cellDate.getFullYear(),
            cellDate.getMonth(),
            1
        );
    }

    renderLeaveCalendar();

});


        grid.appendChild(dayButton);

    }

    renderLeaveCalendarDetails(
        leaveCalendarSelectedDateKey
    );

}


/* MONTH NAVIGATION */

const previousLeaveMonthButton = document.getElementById(
    "previousLeaveMonth"
);

const nextLeaveMonthButton = document.getElementById(
    "nextLeaveMonth"
);

const todayLeaveMonthButton = document.getElementById(
    "todayLeaveMonth"
);

if (previousLeaveMonthButton) {

    previousLeaveMonthButton.addEventListener("click", () => {

        leaveCalendarViewDate = new Date(
            leaveCalendarViewDate.getFullYear(),
            leaveCalendarViewDate.getMonth() - 1,
            1
        );

        leaveCalendarSelectedDateKey = "";

        renderLeaveCalendar();

    });

}

if (nextLeaveMonthButton) {

    nextLeaveMonthButton.addEventListener("click", () => {

        leaveCalendarViewDate = new Date(
            leaveCalendarViewDate.getFullYear(),
            leaveCalendarViewDate.getMonth() + 1,
            1
        );

        leaveCalendarSelectedDateKey = "";

        renderLeaveCalendar();

    });

}

if (todayLeaveMonthButton) {

    todayLeaveMonthButton.addEventListener("click", () => {

        const today = new Date();

        leaveCalendarViewDate = new Date(
            today.getFullYear(),
            today.getMonth(),
            1
        );

        leaveCalendarSelectedDateKey =
            getLeaveCalendarDateKey(today);

        renderLeaveCalendar();

    });

}



/* =========================================================
   UPDATE LEAVE EMPLOYEE DROPDOWN
========================================================= */

function updateLeaveEmployeeDropdown() {

    const select =
        document.getElementById(
            "leaveEmployee"
        );


    if (!select) {
        return;
    }


    select.innerHTML = `
        <option value="">
            Select Employee
        </option>
    `;


    /* =====================================================
       EMPLOYEE
    ===================================================== */

    if (currentRole === "employee") {

        const employeeId =
            String(
                currentUser.employee_id || ""
            );


        const employee =
            employees.find(
                item =>
                    String(item.id) ===
                    employeeId
            );


        if (employee) {

            const option =
                document.createElement(
                    "option"
                );


            option.value =
                String(employee.id);


            option.textContent =
                `${employee.id} - ${employee.name}`;


            option.selected = true;


            select.appendChild(option);
        }


        // Employee cannot change the employee selection
        select.disabled = true;

        return;
    }


    /* =====================================================
       ADMIN / HR
    ===================================================== */

    select.disabled = false;


    employees.forEach(employee => {

        const option =
            document.createElement(
                "option"
            );


        option.value =
            String(employee.id);


        option.textContent =
            `${employee.id} - ${employee.name}`;


        select.appendChild(option);
    });
}


/* =========================================================
   SAVE LEAVE
========================================================= */

async function saveLeave() {

    const employeeId =
        document.getElementById(
            "leaveEmployee"
        ).value;


    const leaveType =
        document.getElementById(
            "leaveType"
        ).value;


    const fromDate =
        document.getElementById(
            "leaveFromDate"
        ).value;


    const toDate =
        document.getElementById(
            "leaveToDate"
        ).value;


    const reason =
        document.getElementById(
            "leaveReason"
        ).value.trim();


    if (!employeeId) {

        alert(
            "Please select an employee."
        );

        return;
    }


    if (!fromDate) {

        alert(
            "Please select from date."
        );

        return;
    }


    if (!toDate) {

        alert(
            "Please select to date."
        );

        return;
    }


    if (toDate < fromDate) {

        alert(
            "To date cannot be before from date."
        );

        return;
    }


    /*
        IMPORTANT:
        Employee ID remains a STRING.
        Example: EMP001
    */

    const leaveData = {

        employeeId: String(employeeId),

        leaveType: leaveType,

        fromDate: fromDate,

        toDate: toDate,

        reason: reason
    };


    try {

        await apiRequest(
            "/leaves",
            "POST",
            leaveData
        );


        alert(
            "Leave applied successfully."
        );


        resetLeaveForm();

        await loadLeaves();

        await loadDashboard();

    }
    catch (error) {

        alert(
            error.message ||
            "Unable to apply leave."
        );
    }
}


/* =========================================================
   RENDER LEAVES
========================================================= */

function renderLeaves() {

    const tableBody =
        document.getElementById(
            "leaveTableBody"
        );


    if (!tableBody) {
        return;
    }


    tableBody.innerHTML = "";


    if (leaveRecords.length === 0) {

        tableBody.innerHTML = `
            <tr>
                <td colspan="8" style="text-align:center;">
                    No leave records found.
                </td>
            </tr>
        `;

        return;
    }


    
    const visibleLeaveRecords =
        String(currentRole || "").toLowerCase() === "employee"
            ? leaveRecords.filter(record =>
                String(record.employee_id) ===
                String(currentUser?.employee_id || "")
            )
            : leaveRecords;


    visibleLeaveRecords.forEach(record => {
    // leaveRecords.forEach(record => {
   

        const row =
            document.createElement(
                "tr"
            );


        const recordId =
            Number(record.id);


        const status =
            String(
                record.status || "Pending"
            )
            .trim()
            .toLowerCase();


        let actionButtons = "";


        /* =====================================================
           ADMIN / HR LEAVE ACTIONS
        ===================================================== */

        // if (currentRole === "admin" || currentRole === "hr") {
        
        if (
            currentRole === "admin" ||
            currentRole === "hr" ||
            currentRole === "management"
        ) {

            if (status === "pending") {

                actionButtons = `
                    <button
                        type="button"
                        onclick="updateLeaveStatus(${recordId}, 'Approved')"
                    >
                        Approve
                    </button>

                    <button
                        type="button"
                        onclick="updateLeaveStatus(${recordId}, 'Rejected')"
                    >
                        Reject
                    </button>
                `;
            }
            else if (status === "approved") {

                actionButtons = `
                    <span>
                        Approved
                    </span>
                `;
            }
            else if (status === "rejected") {

                actionButtons = `
                    <span>
                        Rejected
                    </span>
                `;
            }

            actionButtons += `
                <button
                    type="button"
                    onclick="deleteLeave(${recordId})"
                >
                    Delete
                </button>
            `;
        }



        /* =====================================================
           EMPLOYEE
        ===================================================== */

        else if (currentRole === "employee") {

            if (status === "pending") {

                actionButtons = `
                    <span>
                        Pending
                    </span>
                `;
            }
            else if (status === "approved") {

                actionButtons = `
                    <span>
                        Approved
                    </span>
                `;
            }
            else if (status === "rejected") {

                actionButtons = `
                    <span>
                        Rejected
                    </span>
                `;
            }
        }


        row.innerHTML = `
            <td>
                ${escapeHTML(record.employee_id)}
            </td>

            <td>
                ${escapeHTML(record.employee_name || "-")}
            </td>

            <td>
                ${escapeHTML(record.leave_type || "-")}
            </td>

            <td>
                ${escapeHTML(record.from_date || "-")}
            </td>

            <td>
                ${escapeHTML(record.to_date || "-")}
            </td>

            <td>
                ${escapeHTML(record.reason || "-")}
            </td>

            <td>
                ${escapeHTML(record.status || "Pending")}
            </td>

            <td>
                ${actionButtons}
            </td>
        `;


        tableBody.appendChild(row);
    });
}

/* =========================================================
   UPDATE LEAVE STATUS
========================================================= */

async function updateLeaveStatus(
    leaveId,
    status
) {

    try {

        await apiRequest(
            `/leaves/${Number(leaveId)}`,
            "PUT",
            {
                status: status
            }
        );


        alert(
            `Leave ${status.toLowerCase()} successfully.`
        );


        await loadLeaves();

        await loadDashboard();

    }
    catch (error) {

        alert(
            error.message ||
            "Unable to update leave status."
        );
    }
}


/* =========================================================
   DELETE LEAVE
========================================================= */

async function deleteLeave(leaveId) {

    const confirmed =
        confirm(
            "Delete this leave record?"
        );


    if (!confirmed) {
        return;
    }


    try {

        await apiRequest(
            `/leaves/${Number(leaveId)}`,
            "DELETE"
        );


        alert(
            "Leave deleted successfully."
        );


        await loadLeaves();

        await loadDashboard();

    }
    catch (error) {

        alert(
            error.message ||
            "Unable to delete leave."
        );
    }
}


/* =========================================================
   RESET LEAVE FORM
========================================================= */

function resetLeaveForm() {

    const employee =
        document.getElementById(
            "leaveEmployee"
        );


    if (employee) {

        employee.value = "";
    }


    const leaveType =
        document.getElementById(
            "leaveType"
        );


    if (leaveType) {

        leaveType.value =
            "Casual Leave";
    }


    const fromDate =
        document.getElementById(
            "leaveFromDate"
        );


    if (fromDate) {

        fromDate.value = "";
    }


    const toDate =
        document.getElementById(
            "leaveToDate"
        );


    if (toDate) {

        toDate.value = "";
    }


    const reason =
        document.getElementById(
            "leaveReason"
        );


    if (reason) {

        reason.value = "";
    }
}


/* =========================================================
   DASHBOARD
========================================================= */

async function loadDashboard() {

    try {

        const data =
            await apiRequest(
                "/dashboard"
            );


        setText(
            "totalEmployees",
            data.totalEmployees ?? 0
        );


        setText(
            "activeEmployees",
            data.activeEmployees ?? 0
        );


        setText(
            "totalDepartments",
            data.totalDepartments ?? 0
        );


        setText(
            "employeesOnLeave",
            data.employeesOnLeave ?? 0
        );


        setText(
            "presentCount",
            data.presentCount ?? 0
        );


        setText(
            "absentCount",
            data.absentCount ?? 0
        );


        setText(
            "halfDayCount",
            data.halfDayCount ?? 0
        );


        setText(
            "wfhCount",
            data.wfhCount ?? 0
        );

    }
    catch (error) {

        console.error(
            "Unable to load dashboard:",
            error
        );
    }
}


/* =========================================================
   REPORT EVENTS
========================================================= */

function setupReportEvents() {

    const employeeReportButton =
        document.getElementById(
            "employeeReportButton"
        );


    const attendanceReportButton =
        document.getElementById(
            "attendanceReportButton"
        );


        const leaveReportButton =
            document.getElementById(
                "leaveReportButton"
            );


        if (employeeReportButton) {

            employeeReportButton.type =
                "button";


            employeeReportButton.addEventListener(
                "click",
                function (event) {

                    event.preventDefault();

                    generateEmployeeReport();
                }
            );
        }


    if (attendanceReportButton) {

        attendanceReportButton.type =
            "button";


        attendanceReportButton.addEventListener(
            "click",
            function (event) {

                event.preventDefault();

                generateAttendanceReport();
            }
        );
    }


    if (leaveReportButton) {

        leaveReportButton.type =
            "button";


        leaveReportButton.addEventListener(
            "click",
            function (event) {

                event.preventDefault();

                generateLeaveReport();
            }
        );
    }
}


/* =========================================================
   EMPLOYEE REPORT
========================================================= */

async function generateEmployeeReport() {

    try {

        const result =
            await apiRequest(
                "/employees"
            );


        const data =
            Array.isArray(result)
                ? result
                : [];


        let rows = "";


        data.forEach(employee => {

            rows += `
                <tr>

                    <td>
                        ${escapeHTML(employee.id)}
                    </td>

                    <td>
                        ${escapeHTML(employee.name)}
                    </td>

                    <td>
                        ${escapeHTML(employee.department)}
                    </td>

                    <td>
                        ${escapeHTML(employee.position)}
                    </td>

                    <td>
                        ${escapeHTML(employee.email || "-")}
                    </td>

                    <td>
                        ${escapeHTML(employee.phone || "-")}
                    </td>

                    <td>
                        ${escapeHTML(employee.joiningDate || "-")}
                    </td>

                    <td>
                        ${escapeHTML(employee.status || "-")}
                    </td>

                </tr>
            `;
        });


        const html = `
            <!DOCTYPE html>

            <html>

            <head>

                <title>
                    Employee Report
                </title>

                <style>

                    body {
                        font-family: Arial, sans-serif;
                        padding: 30px;
                    }

                    h1 {
                        text-align: center;
                    }

                    table {
                        width: 100%;
                        border-collapse: collapse;
                        margin-top: 25px;
                    }

                    th,
                    td {
                        border: 1px solid #ccc;
                        padding: 10px;
                        text-align: left;
                    }

                    th {
                        background: #f2f2f2;
                    }

                    .print-button {
                        margin-bottom: 20px;
                        padding: 10px 18px;
                        cursor: pointer;
                    }

                    @media print {

                        .print-button {
                            display: none;
                        }

                    }

                </style>

            </head>

            <body>

                <button
                    class="print-button"
                    onclick="window.print()"
                >
                    Print Report
                </button>

                <h1>
                    Employee Report
                </h1>

                <p>
                    Generated on:
                    ${new Date().toLocaleString()}
                </p>

                <table>

                    <thead>

                        <tr>

                            <th>ID</th>

                            <th>Name</th>

                            <th>Department</th>

                            <th>Position</th>

                            <th>Email</th>

                            <th>Phone</th>

                            <th>Joining Date</th>

                            <th>Status</th>

                        </tr>

                    </thead>

                    <tbody>
                        ${rows}
                    </tbody>

                </table>

            </body>

            </html>
        `;


        openReportWindow(
            html,
            "Employee Report"
        );

    }
    catch (error) {

        alert(
            error.message ||
            "Unable to generate employee report."
        );
    }
}


/* =========================================================
   ATTENDANCE REPORT
========================================================= */

async function generateAttendanceReport() {

    try {

        const result =
            await apiRequest(
                "/attendance"
            );


        const data =
            Array.isArray(result)
                ? result
                : [];


        let rows = "";


        data.forEach(record => {

            rows += `
                <tr>

                    <td>
                        ${escapeHTML(record.employee_id)}
                    </td>

                    <td>
                        ${escapeHTML(record.employee_name || "-")}
                    </td>

                    <td>
                        ${escapeHTML(record.date || "-")}
                    </td>

                    <td>
                        ${escapeHTML(record.status || "-")}
                    </td>

                    <td>
                        ${escapeHTML(record.check_in || "-")}
                    </td>

                    <td>
                        ${escapeHTML(record.check_out || "-")}
                    </td>

                    <td>
                        ${escapeHTML(record.remarks || "-")}
                    </td>

                </tr>
            `;
        });


        const html = `
            <!DOCTYPE html>

            <html>

            <head>

                <title>
                    Attendance Report
                </title>

                <style>

                    body {
                        font-family: Arial, sans-serif;
                        padding: 30px;
                    }

                    h1 {
                        text-align: center;
                    }

                    table {
                        width: 100%;
                        border-collapse: collapse;
                        margin-top: 25px;
                    }

                    th,
                    td {
                        border: 1px solid #ccc;
                        padding: 10px;
                        text-align: left;
                    }

                    th {
                        background: #f2f2f2;
                    }

                    .print-button {
                        margin-bottom: 20px;
                        padding: 10px 18px;
                        cursor: pointer;
                    }

                    @media print {

                        .print-button {
                            display: none;
                        }

                    }

                </style>

            </head>

            <body>

                <button
                    class="print-button"
                    onclick="window.print()"
                >
                    Print Report
                </button>

                <h1>
                    Attendance Report
                </h1>

                <p>
                    Generated on:
                    ${new Date().toLocaleString()}
                </p>

                <table>

                    <thead>

                        <tr>

                            <th>Employee ID</th>

                            <th>Employee Name</th>

                            <th>Date</th>

                            <th>Status</th>

                            <th>Check In</th>

                            <th>Check Out</th>

                            <th>Remarks</th>

                        </tr>

                    </thead>

                    <tbody>
                        ${rows}
                    </tbody>

                </table>

            </body>

            </html>
        `;


        openReportWindow(
            html,
            "Attendance Report"
        );

    }
    catch (error) {

        alert(
            error.message ||
            "Unable to generate attendance report."
        );
    }
}


/* =========================================================
   EMPLOYEE PROFILE - ATTENDANCE & LEAVE DETAILS
========================================================= */

async function loadEmployeeProfileDetails(employeeId) {

    const id = String(employeeId).trim();

    let attendance = [];
    let leaves = [];

    try {
        const attendanceResult =
            await apiRequest("/attendance");

        if (Array.isArray(attendanceResult)) {
            attendance =
                attendanceResult.filter(
                    record =>
                       String(record.employee_id).trim() === id
                );
        }
    }
    catch (error) {
        console.error(
            "Unable to load profile attendance:",
            error
        );
    }


    try {
        const leaveResult =
            await apiRequest("/leaves");

        if (Array.isArray(leaveResult)) {
            leaves =
                leaveResult.filter(
                    record =>
                        String(record.employee_id) === id
                );
        }
    }
    catch (error) {
        console.error(
            "Unable to load profile leaves:",
            error
        );
    }


    let present = 0;
    let absent = 0;
    let halfDay = 0;
    let wfh = 0;


    attendance.forEach(record => {

        const status =
            String(record.status || "")
                .trim()
                .toLowerCase();


        if (status === "present") {
            present++;
        }
        else if (status === "absent") {
            absent++;
        }
        else if (
            status === "half day" ||
            status === "halfday"
        ) {
            halfDay++;
        }
        else if (
            status === "work from home" ||
            status === "wfh"
        ) {
            wfh++;
        }
    });


    let leaveRows = "";


    if (leaves.length === 0) {

        leaveRows = `
            <tr>
                <td colspan="5" style="text-align:center;">
                    No leave records found.
                </td>
            </tr>
        `;

    }
    else {

        leaves.forEach(record => {

            leaveRows += `
                <tr>

                    <td>
                        ${escapeHTML(
                            record.leave_type || "-"
                        )}
                    </td>

                    <td>
                        ${escapeHTML(
                            record.from_date || "-"
                        )}
                    </td>

                    <td>
                        ${escapeHTML(
                            record.to_date || "-"
                        )}
                    </td>

                    <td>
                        ${escapeHTML(
                            record.reason || "-"
                        )}
                    </td>

                    <td>
                        ${escapeHTML(
                            record.status || "-"
                        )}
                    </td>

                </tr>
            `;
        });
    }


    let section =
        document.getElementById(
            "profileExtraDetails"
        );


    if (!section) {

        section =
            document.createElement("div");

        section.id =
            "profileExtraDetails";


    const profileContent = 
    document.querySelector( 
        "#employeeProfileModal .profile-content" 
    );


if (profileContent) { 

    const closeButton =
        document.getElementById(
            "closeProfileButton2"
        );

    if (closeButton) {

        profileContent.insertBefore(
            section,
            closeButton
        );

    }
    else {

        profileContent.appendChild(
            section
        );
    }
}
    }


    if (!section) {
        return;
    }


    section.innerHTML = `

        <div style="
            margin-top:25px;
            padding-top:20px;
            border-top:1px solid #ddd;
        ">

            <h3>
                Attendance Summary
            </h3>

            <div style="
                display:flex;
                gap:20px;
                flex-wrap:wrap;
                margin-top:15px;
            ">

                <div>
                    <strong>Total:</strong>
                    ${attendance.length}
                </div>

                <div>
                    <strong>Present:</strong>
                    ${present}
                </div>

                <div>
                    <strong>Absent:</strong>
                    ${absent}
                </div>

                <div>
                    <strong>Half Day:</strong>
                    ${halfDay}
                </div>

                <div>
                    <strong>WFH:</strong>
                    ${wfh}
                </div>

            </div>

        </div>


        <div style="
            margin-top:25px;
            padding-top:20px;
            border-top:1px solid #ddd;
        ">

            <h3>
                Leave History
            </h3>

            <div style="
                overflow-x:auto;
                margin-top:15px;
            ">

                <table style="
                    width:100%;
                    border-collapse:collapse;
                ">

                    <thead>
                        <tr>

                            <th style="
                                border:1px solid #ccc;
                                padding:8px;
                            ">
                                Leave Type
                            </th>

                            <th style="
                                border:1px solid #ccc;
                                padding:8px;
                            ">
                                From
                            </th>

                            <th style="
                                border:1px solid #ccc;
                                padding:8px;
                            ">
                                To
                            </th>

                            <th style="
                                border:1px solid #ccc;
                                padding:8px;
                            ">
                                Reason
                            </th>

                            <th style="
                                border:1px solid #ccc;
                                padding:8px;
                            ">
                                Status
                            </th>

                        </tr>
                    </thead>

                    <tbody>
                        ${leaveRows}
                    </tbody>

                </table>

            </div>

        </div>
    `;
}



/* =========================================================
   LOAD LOGGED-IN EMPLOYEE'S OWN PROFILE
========================================================= */

function loadEmployeeSelfProfile(employeeId) {

    const profileContent = document.getElementById(
        "employeeSelfProfileContent"
    );

    if (!profileContent) {
        console.error("Employee self-profile section not found.");
        return;
    }

    const id = String(employeeId || "").trim();

    const employee = employees.find(item =>
        String(item.id || "").trim() === id
    );

    if (!employee) {
        profileContent.innerHTML =
            "<p>Your employee profile could not be found.</p>";
        return;
    }

    const fields = [
        ["Employee ID", employee.id],
        ["Employee Name", employee.name],
        ["Department", employee.department],
        ["Position", employee.position],
        ["Email Address", employee.email],
        ["Phone Number", employee.phone],
        ["Joining Date", employee.joiningDate],
        ["Employment Status", employee.status]
    ];

    profileContent.innerHTML = `
        <div class="self-profile-card">

            <div class="self-profile-header">
                <div class="self-profile-avatar">
                    ${escapeHTML(
                        String(employee.name || "E")
                            .trim()
                            .charAt(0)
                            .toUpperCase()
                    )}
                </div>

                <div>
                    <h3>${escapeHTML(employee.name || "Employee")}</h3>
                    <p>${escapeHTML(employee.id || "-")}</p>
                    <span class="self-profile-status">
                        ${escapeHTML(employee.status || "Unknown")}
                    </span>
                </div>
            </div>

            <div class="self-profile-grid">
                ${fields.map(([label, value]) => `
                    <div class="self-profile-field">
                        <label>${escapeHTML(label)}</label>
                        <p>${escapeHTML(String(value || "-"))}</p>
                    </div>
                `).join("")}
            </div>

        </div>
    `;
}



/* =========================================================
   PROFILE DETAILS GLOBAL
========================================================= */

window.loadEmployeeProfileDetails =
    loadEmployeeProfileDetails;


/* =========================================================
   OPEN REPORT WINDOW
========================================================= */

function openReportWindow(
    html,
    title
) {

    const reportWindow =
        window.open(
            "",
            "_blank",
            "width=1200,height=800"
        );


    if (!reportWindow) {

        alert(
            "The report window was blocked by your browser. Please allow pop-ups for this site."
        );

        return;
    }


    reportWindow.document.open();

    reportWindow.document.write(
        html
    );

    reportWindow.document.close();

    reportWindow.document.title =
        title;
}


/* =========================================================
   DEPARTMENT FILTER
========================================================= */

function populateDepartmentFilter() {

    const select =
        document.getElementById(
            "departmentFilter"
        );


    if (!select) {
        return;
    }


    const currentValue =
        select.value;


    select.innerHTML = `
        <option value="all">
            All Departments
        </option>
    `;


    departments.forEach(department => {

        const option =
            document.createElement(
                "option"
            );


        option.value =
            department.name;


        option.textContent =
            department.name;


        select.appendChild(option);
    });


    employees.forEach(employee => {

        const name =
            String(
                employee.department || ""
            ).trim();


        if (!name) {
            return;
        }


        const alreadyExists =
            Array.from(
                select.options
            ).some(
                option =>
                    option.value === name
            );


        if (!alreadyExists) {

            const option =
                document.createElement(
                    "option"
                );


            option.value =
                name;


            option.textContent =
                name;


            select.appendChild(option);
        }
    });


    if (
        currentValue &&
        Array.from(select.options)
            .some(
                option =>
                    option.value === currentValue
            )
    ) {

        select.value =
            currentValue;
    }
}


/* =========================================================
   POPULATE EMPLOYEE DROPDOWNS
========================================================= */

function populateEmployeeDropdowns() {

    updateAttendanceEmployeeDropdown();

    updateLeaveEmployeeDropdown();
}


/* =========================================================
   READ FILE
========================================================= */

function readFileAsDataURL(file) {

    return new Promise(
        (resolve, reject) => {

            const reader =
                new FileReader();


            reader.onload =
                function () {

                    resolve(
                        reader.result
                    );
                };


            reader.onerror =
                function () {

                    reject(
                        reader.error
                    );
                };


            reader.readAsDataURL(file);
        }
    );
}


/* =========================================================
   THEME
========================================================= */

function setupTheme() {

    const themeButton =
        document.getElementById(
            "themeButton"
        );


    if (!themeButton) {
        return;
    }


    themeButton.type =
        "button";


    const savedTheme =
        localStorage.getItem(
            "emsTheme"
        );


    if (savedTheme === "dark") {

        document.body.classList.add(
            "dark-mode"
        );


        themeButton.textContent =
            "☀️";

    }
    else {

        document.body.classList.remove(
            "dark-mode"
        );


        themeButton.textContent =
            "🌙";
    }


    themeButton.addEventListener(
        "click",
        function (event) {

            event.preventDefault();


            document.body.classList.toggle(
                "dark-mode"
            );


            const isDark =
                document.body.classList.contains(
                    "dark-mode"
                );


            localStorage.setItem(
                "emsTheme",
                isDark
                    ? "dark"
                    : "light"
            );


            themeButton.textContent =
                isDark
                    ? "☀️"
                    : "🌙";
        }
    );
}


/* =========================================================
   SET TODAY DATE
========================================================= */

function setTodayDate() {

    const attendanceDate =
        document.getElementById(
            "attendanceDate"
        );


    if (
        attendanceDate &&
        !attendanceDate.value
    ) {

        attendanceDate.value =
            getTodayDate();
    }
}


/* =========================================================
   SET TEXT
========================================================= */

function setText(
    elementId,
    value
) {

    const element =
        document.getElementById(
            elementId
        );


    if (element) {

        element.textContent =
            value ?? "";
    }
}


/* =========================================================
   GET INITIALS
========================================================= */

function getInitials(name) {

    if (!name) {
        return "?";
    }


    const parts =
        String(name)
            .trim()
            .split(/\s+/);


    if (parts.length === 1) {

        return parts[0]
            .substring(0, 2)
            .toUpperCase();
    }


    return (
        parts[0][0] +
        parts[parts.length - 1][0]
    ).toUpperCase();
}


/* =========================================================
   ESCAPE HTML
========================================================= */

function escapeHTML(value) {

    if (
        value === null ||
        value === undefined
    ) {

        return "";
    }


    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}


/* =========================================================
   ESCAPE JAVASCRIPT STRING
========================================================= */

function escapeJS(value) {

    return String(value ?? "")
        .replace(/\\/g, "\\\\")
        .replace(/'/g, "\\'")
        .replace(/"/g, '\\"')
        .replace(/\r/g, "\\r")
        .replace(/\n/g, "\\n");
}


/* =========================================================
   TODAY DATE STRING
========================================================= */

function getTodayDate() {

    const now =
        new Date();


    const year =
        now.getFullYear();


    const month =
        String(
            now.getMonth() + 1
        ).padStart(2, "0");


    const day =
        String(
            now.getDate()
        ).padStart(2, "0");


    return `${year}-${month}-${day}`;
}


document.addEventListener("click", async function (event) {

    if (event.target.id !== "requestLeaveButton") {
        return;
    }

    const employeeId =
        document.getElementById("profileID")?.textContent.trim();

    const leaveType =
        document.getElementById("requestLeaveType")?.value;

    const fromDate =
        document.getElementById("requestLeaveFrom")?.value;

    const toDate =
        document.getElementById("requestLeaveTo")?.value;

    const reason =
        document.getElementById("requestLeaveReason")?.value.trim();

    if (!employeeId || !leaveType || !fromDate || !toDate || !reason) {
        alert("Please fill all leave details.");
        return;
    }

    if (new Date(toDate) < new Date(fromDate)) {
        alert("To Date cannot be before From Date.");
        return;
    }
    
    try {

    await apiRequest(
        "/leaves",
        "POST",
        {
            employeeId: employeeId,
            leaveType: leaveType,
            fromDate: fromDate,
            toDate: toDate,
            reason: reason
        }
    );

    alert("Leave request submitted successfully.");

    document.getElementById("requestLeaveType").value = "";
    document.getElementById("requestLeaveFrom").value = "";
    document.getElementById("requestLeaveTo").value = "";
    document.getElementById("requestLeaveReason").value = "";

    await loadEmployeeProfileDetails(employeeId);

}
catch (error) {

    console.error("Leave request failed:", error);

    alert("Unable to submit leave request: " + error.message);
}


});


// =======================================================
// generateLeaveReport()
// =======================================================

async function generateLeaveReport() {

    try {

        // ----------------------------------------------------
        // LOAD LEAVE RECORDS
        // ----------------------------------------------------

        const leaveResult =
            await apiRequest("/leaves");

        const leaveData =
            Array.isArray(leaveResult)
                ? leaveResult
                : [];


        // ----------------------------------------------------
        // LOAD EMPLOYEE RECORDS
        // Gives employee name + current status
        // ----------------------------------------------------

        const employeeResult =
            await apiRequest("/employees");

        const employeeData =
            Array.isArray(employeeResult)
                ? employeeResult
                : [];


        // ----------------------------------------------------
        // CREATE EMPLOYEE LOOKUP
        // ----------------------------------------------------

        const employeeMap = new Map();

        employeeData.forEach(employee => {

            employeeMap.set(
                String(employee.id),
                employee
            );

        });


        // ----------------------------------------------------
        // BUILD REPORT DATA
        // ----------------------------------------------------

        const reportData = [];


        // ----------------------------------------------------
        // 1. ADD ALL LEAVE MANAGEMENT RECORDS
        // ----------------------------------------------------

        leaveData.forEach(record => {

            const employee =
                employeeMap.get(
                    String(record.employee_id)
                );


            reportData.push({

                employee_id:
                    record.employee_id || "-",

                employee_name:
                    employee
                        ? employee.name
                        : "-",

                leave_type:
                    record.leave_type || "-",

                from_date:
                    record.from_date || "-",

                to_date:
                    record.to_date || "-",

                reason:
                    record.reason || "-",

                status:
                    record.status || "-"

            });

        });


        // ----------------------------------------------------
        // 2. ADD EMPLOYEES CURRENTLY MARKED "ON LEAVE"
        // ----------------------------------------------------

        employeeData.forEach(employee => {

            const employeeStatus =
                String(employee.status || "")
                    .trim()
                    .toLowerCase();


            if (employeeStatus === "on leave") {

                reportData.push({

                    employee_id:
                        employee.id || "-",

                    employee_name:
                        employee.name || "-",

                    leave_type:
                        "-",

                    from_date:
                        "-",

                    to_date:
                        "-",

                    reason:
                        "-",

                    status:
                        "On Leave"

                });

            }

        });


        // ----------------------------------------------------
        // BUILD TABLE ROWS
        // ----------------------------------------------------

        let rows = "";


        if (reportData.length === 0) {

            rows = `
                <tr>

                    <td
                        colspan="7"
                        style="text-align:center;"
                    >
                        No leave records found.
                    </td>

                </tr>
            `;

        }
        else {

            reportData.forEach(record => {

                rows += `
                    <tr>

                        <td>
                            ${escapeHTML(
                                String(
                                    record.employee_id || "-"
                                )
                            )}
                        </td>

                        <td>
                            ${escapeHTML(
                                String(
                                    record.employee_name || "-"
                                )
                            )}
                        </td>

                        <td>
                            ${escapeHTML(
                                String(
                                    record.leave_type || "-"
                                )
                            )}
                        </td>

                        <td>
                            ${escapeHTML(
                                String(
                                    record.from_date || "-"
                                )
                            )}
                        </td>

                        <td>
                            ${escapeHTML(
                                String(
                                    record.to_date || "-"
                                )
                            )}
                        </td>

                        <td>
                            ${escapeHTML(
                                String(
                                    record.reason || "-"
                                )
                            )}
                        </td>

                        <td>
                            ${escapeHTML(
                                String(
                                    record.status || "-"
                                )
                            )}
                        </td>

                    </tr>
                `;

            });

        }


        // ----------------------------------------------------
        // REPORT HTML
        // ----------------------------------------------------

        const html = `
            <!DOCTYPE html>

            <html>

            <head>

                <meta charset="UTF-8">

                <title>Leave Report</title>

                <style>

                    body {
                        font-family: Arial, sans-serif;
                        padding: 30px;
                        color: #222;
                    }

                    h1 {
                        text-align: center;
                        margin-bottom: 10px;
                    }

                    .generated-date {
                        text-align: center;
                        margin-bottom: 20px;
                        color: #555;
                    }

                    table {
                        width: 100%;
                        border-collapse: collapse;
                        margin-top: 25px;
                    }

                    th,
                    td {
                        border: 1px solid #ccc;
                        padding: 10px;
                        text-align: left;
                    }

                    th {
                        background: #f2f2f2;
                        font-weight: bold;
                    }

                    tr:nth-child(even) {
                        background: #fafafa;
                    }

                    .print-button {
                        margin-bottom: 20px;
                        padding: 10px 18px;
                        cursor: pointer;
                        border: none;
                        background: #333;
                        color: white;
                        border-radius: 4px;
                    }

                    .print-button:hover {
                        background: #555;
                    }

                    @media print {

                        .print-button {
                            display: none;
                        }

                        body {
                            padding: 0;
                        }

                    }

                </style>

            </head>


            <body>

                <button
                    class="print-button"
                    onclick="window.print()"
                >
                    Print Report
                </button>


                <h1>
                    Leave Report
                </h1>


                <div class="generated-date">

                    Generated on:
                    ${new Date().toLocaleString()}

                </div>


                <table>

                    <thead>

                        <tr>

                            <th>Employee ID</th>

                            <th>Employee Name</th>

                            <th>Leave Type</th>

                            <th>From Date</th>

                            <th>To Date</th>

                            <th>Reason</th>

                            <th>Status</th>

                        </tr>

                    </thead>


                    <tbody>

                        ${rows}

                    </tbody>

                </table>


            </body>

            </html>
        `;


        // ----------------------------------------------------
        // OPEN REPORT
        // ----------------------------------------------------

        openReportWindow(
            html,
            "Leave Report"
        );

    }


    catch (error) {

        console.error(
            "Unable to generate leave report:",
            error
        );


        alert(
            error.message ||
            "Unable to generate leave report."
        );

    }

}


// =======================================================
// LOGOUT
// =======================================================

function setupLogout() {

    const logoutButton = document.getElementById("logoutButton");

    if (!logoutButton) {
        console.error("Logout button not found.");
        return;
    }

    logoutButton.addEventListener("click", async function () {

        const confirmLogout = confirm(
            "Are you sure you want to logout?"
        );

        if (!confirmLogout) {
            return;
        }

        try {

            await apiRequest("/logout", "POST");

            // Clear current login information
            currentUser = null;
            currentRole = null;

            // Show login screen
            const loginScreen =
                document.getElementById("loginScreen");

            if (loginScreen) {
                loginScreen.style.display = "flex";
            }

            // Clear login fields
            const usernameInput =
                document.getElementById("loginUsername");

            const passwordInput =
                document.getElementById("loginPassword");

            if (usernameInput) {
                usernameInput.value = "";
            }

            if (passwordInput) {
                passwordInput.value = "";
            }

            // Hide login error
            const loginError =
                document.getElementById("loginError");

            if (loginError) {
                loginError.style.display = "none";
            }

        } catch (error) {

            console.error("Logout failed:", error);

            alert(
                error.message ||
                "Logout failed. Please try again."
            );
        }
    });
}


/* =========================================================
USER ACCOUNT MANAGEMENT
========================================================= */

function setupUserAccountEvents() {


const roleSelect =
    document.getElementById("newUserRole");

const employeeSelect =
    document.getElementById("newUserEmployee");

const createButton =
    document.getElementById("createUserButton");

const clearButton =
    document.getElementById("clearUserButton");


/* =====================================================
   ROLE CHANGE
===================================================== */

if (roleSelect) {

    roleSelect.addEventListener(
        "change",
        function () {

            // if (
            //     roleSelect.value === "employee"
            // ) {

            if (
                roleSelect.value === "employee" ||
                roleSelect.value === "hr"
            ) {

                if (employeeSelect) {
                    employeeSelect.disabled = false;
                }

            } else {

                if (employeeSelect) {
                    employeeSelect.value = "";
                    employeeSelect.disabled = true;
                }
            }
        }
    );
}


/* =====================================================
   CREATE ACCOUNT
===================================================== */

if (createButton) {

    createButton.addEventListener(
        "click",
        async function () {

            const username =
                document.getElementById(
                    "newUsername"
                )?.value.trim();

            const password =
                document.getElementById(
                    "newPassword"
                )?.value;

            const role =
                document.getElementById(
                    "newUserRole"
                )?.value;

            const employeeId =
                document.getElementById(
                    "newUserEmployee"
                )?.value;


            if (!username || !password || !role) {

                alert(
                    "Please enter username, password and role."
                );

                return;
            }


            if (
                role === "employee" &&
                !employeeId
            ) {

                alert(
                    "Please select an employee."
                );

                return;
            }


            createButton.disabled = true;

            createButton.textContent =
                "Creating...";


            try {

                await apiRequest(
                    "/users",
                    "POST",
                    {
                        username: username,
                        password: password,
                        role: role,
                        // employee_id:
                        //     role === "employee"
                        //         ? employeeId
                        //         : null
                        employee_id:
                        (role === "employee" || role === "hr")
                        ? (employeeId || null)
                        : null
                    }
                );


                alert(
                    "User account created successfully."
                );


                clearUserAccountForm();


            } catch (error) {

                console.error(
                    "Create user failed:",
                    error
                );

                alert(
                    error.message ||
                    "Unable to create user account."
                );


            } finally {

                createButton.disabled = false;

                createButton.textContent =
                    "Create Account";
            }
        }
    );
}


/* =====================================================
   CLEAR BUTTON
===================================================== */

if (clearButton) {

    clearButton.addEventListener(
        "click",
        function () {

            clearUserAccountForm();
        }
    );
}


/* =====================================================
   INITIAL STATE
===================================================== */

if (employeeSelect) {
    employeeSelect.disabled = true;
}


}

/* =========================================================
LOAD EMPLOYEES INTO USER ACCOUNT DROPDOWN
========================================================= */

function loadUserAccountEmployees() {


const employeeSelect =
    document.getElementById(
        "newUserEmployee"
    );

if (!employeeSelect) {
    return;
}


employeeSelect.innerHTML = `
    <option value="">
        Select Employee
    </option>
`;


employees.forEach(employee => {

    const option =
        document.createElement("option");

    option.value =
        String(employee.id);

    option.textContent =
        `${employee.id} - ${employee.name}`;

    employeeSelect.appendChild(option);
});


}

/* =========================================================
CLEAR USER ACCOUNT FORM
========================================================= */

function clearUserAccountForm() {

const username =
    document.getElementById(
        "newUsername"
    );

const password =
    document.getElementById(
        "newPassword"
    );

const role =
    document.getElementById(
        "newUserRole"
    );

const employee =
    document.getElementById(
        "newUserEmployee"
    );


if (username) {
    username.value = "";
}

if (password) {
    password.value = "";
}

if (role) {
    role.value = "";
}

if (employee) {
    employee.value = "";
    employee.disabled = true;
}


}


/* =========================================================
   GLOBAL FUNCTIONS
   Required by onclick="" inside generated HTML
========================================================= */

window.showSection =
    showSection;


window.editEmployee =
    editEmployee;


window.deleteEmployee =
    deleteEmployee;


window.viewEmployee =
    viewEmployee;


window.editAttendance =
    editAttendance;


window.deleteAttendance =
    deleteAttendance;


window.editDepartment =
    editDepartment;


window.deleteDepartment =
    deleteDepartment;


window.updateLeaveStatus =
    updateLeaveStatus;


window.deleteLeave =
    deleteLeave;


window.generateEmployeeReport =
    generateEmployeeReport;


window.generateAttendanceReport =
    generateAttendanceReport;


window.generateLeaveReport =
    generateLeaveReport;



function setupHeaderProfileDropdown() {
    const profileButton = document.getElementById("profileDropdownButton");
    const profileMenu = document.getElementById("profileDropdownMenu");
    const viewProfileButton = document.getElementById("viewMyProfileButton");
    const logoutButton = document.getElementById("profileLogoutButton");

    if (profileButton && profileMenu) {
        profileButton.addEventListener("click", function () {
            const isClosed =
                window.getComputedStyle(profileMenu).display === "none";

            profileMenu.style.display = isClosed ? "block" : "none";
            profileButton.setAttribute("aria-expanded", String(isClosed));
        });
    }

    if (viewProfileButton) {
        viewProfileButton.addEventListener("click", function () {
            if (String(currentRole).toLowerCase() === "employee") {
                showSection("employeeSelfProfileSection");
            } else {
                showSection("employeeSection");
            }

            if (profileMenu) {
                profileMenu.style.display = "none";
            }
        });
    }

    if (logoutButton) {
        logoutButton.addEventListener("click", function () {
            const existingLogoutButton =
                document.getElementById("logoutButton");

            if (existingLogoutButton) {
                existingLogoutButton.click();
            }
        });
    }
}
