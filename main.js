import { Zoo } from "./modules/zoo.js";
import { API } from "./modules/api.js";
import { Security } from "./modules/security.js";
import { UI } from "./modules/ui.js";
import { Admin } from "./modules/admin.js";
import './components/AnimalCard.js';
import { ValueError, AnimalFund } from "./modules/fund.js";
import { parseBirthDate } from "./modules/ages.js";

function runFundTests() {
    console.log("--- Fund Tests ---");
    const results = [];
    const assert = (name, cond) =>
        results.push({ Test: name, Result: cond ? "PASS (Green)" : "FAIL (Red)" });

    const throwsValueError = (fn) => {
        try { fn(); return false; }
        catch (e) { return e instanceof ValueError; }
    };

    // TEST 1
    const f1 = new AnimalFund(10);
    f1.deposit(5);
    assert("Test 1: Deposit increases balance", f1.balance === 15);

    // TEST 2
    const f2 = new AnimalFund(10);
    assert("Test 2: Negative deposit throws ValueError", throwsValueError(() => f2.deposit(-5)));

    // TEST 3
    const f3 = new AnimalFund(10);
    assert("Test 3: Overdraw throws ValueError", throwsValueError(() => f3.withdraw(50, true)));

    // TEST 4
    const f4 = new AnimalFund(10);
    f4.close();
    assert("Test 4: Closed fund rejects all transactions",
        throwsValueError(() => f4.deposit(5)) && throwsValueError(() => f4.withdraw(5, true)));

    // TEST 5
    const f5 = new AnimalFund(10);
    assert("Test 5: Non-admin cannot withdraw", throwsValueError(() => f5.withdraw(5, false)));

    console.table(results);
    console.log("--- Fund Tests Complete ---");
}

let coor = { latitude: 0, longitude: 0 };
const REGEX_PATTERNS = {
    // Allows 2-30 letters/spaces, starting with a capital letter
    name: /^[A-Z][a-zA-Z\s]{1,29}$/,
    // Allows 2-30 letters/spaces, starting with a capital letter
    species: /^[A-Z][a-zA-Z\s]{1,29}$/,
    // Health keywords
    health: /^(Healthy|Good|Excellent|Fair|Sick|Critical)$/i
};

document.addEventListener("DOMContentLoaded", async () => {
    Security.generateCSRFToken();
    //Security.createAdminToken();
    localStorage.removeItem("admin");

    document.getElementById("admin-login-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const pw = document.getElementById("admin-password");
        const ok = await Security.adminLogin(pw.value);
        pw.value = "";
        document.getElementById("admin-login-feedback").textContent =
            ok ? "Admin mode on (1 hour)." : "Login failed.";
        updateAdminUI();  
        

        ["show-filter", "sort-by"].forEach((id) => {
        document.getElementById(id)?.addEventListener("change", () => {
            UI.renderAnimals(container, coor.longitude, coor.latitude);
        });
    });
        //UI.renderAnimals(container, coor.longitude, coor.latitude);
    });

    const container = document.getElementById("zoo-container");
    const feedback = document.getElementById("form-feedback");
    const addAnimalForm = document.getElementById("add-animal-form");
    const globalFeedback = document.getElementById("add-animal-feedback");


    const addAnimalSection = document.getElementById("add-animal-section");

    const updateAdminUI = () => {
        const admin = Security.isAdmin();
        addAnimalSection?.classList.toggle("hidden", !admin);
        const btn = addAnimalForm?.querySelector('button[type="submit"]');
        if (btn) btn.disabled = !admin;
    };
    updateAdminUI();


    if (addAnimalForm) {
        // I didnt want to type it multiple times.
        const validateField = (inputEl, feedbackEl, regex, errorMsg) => {
            const value = inputEl.value.trim();
            if (!regex.test(value)) {
                inputEl.classList.add("invalid");
                inputEl.classList.remove("valid");
                feedbackEl.textContent = errorMsg;
                feedbackEl.className = "feedback-msg error";
                return false;
            } else {
                inputEl.classList.add("valid");
                inputEl.classList.remove("invalid");
                feedbackEl.textContent = "✓ Looks good!";
                feedbackEl.className = "feedback-msg success";
                return true;
            }
        };

        const nameInput = document.getElementById("animal-name");
        const nameFeedback = document.getElementById("name-feedback");
        const speciesInput = document.getElementById("animal-species");
        const speciesFeedback = document.getElementById("species-feedback");
        const healthInput = document.getElementById("animal-health");
        const healthFeedback = document.getElementById("health-feedback");
        const birthInput = document.getElementById("animal-birthdate");
        const birthFeedback = document.getElementById("birthdate-feedback");
        birthInput.max = new Date().toLocaleDateString("en-CA"); 

        const validateBirthDate = () => {
            if (!birthInput.value) { // optional field
                birthInput.classList.remove("valid", "invalid");
                birthFeedback.textContent = "";
                return true;
            }
            try {
                parseBirthDate(birthInput.value);
                birthInput.classList.add("valid");
                birthInput.classList.remove("invalid");
                birthFeedback.textContent = "✓ Looks good!";
                birthFeedback.className = "feedback-msg success";
                return true;
            } catch (err) {
                birthInput.classList.add("invalid");
                birthInput.classList.remove("valid");
                birthFeedback.textContent = err.message;
                birthFeedback.className = "feedback-msg error";
                return false;
            }
        };
        birthInput.addEventListener("input", validateBirthDate);

        // Input listeners for real time validation
        nameInput?.addEventListener("input", () => {
            validateField(nameInput, nameFeedback, REGEX_PATTERNS.name, "Name must start with a capital letter and contain only letters (min 2 chars).");
        });

        speciesInput?.addEventListener("input", () => {
            validateField(speciesInput, speciesFeedback, REGEX_PATTERNS.species, "Species must start with a capital letter and contain only letters (min 2 chars).");
        });

        healthInput?.addEventListener("input", () => {
            validateField(healthInput, healthFeedback, REGEX_PATTERNS.health, "Please enter a valid status (Healthy, Good, Excellent, Fair, Sick).");
        });

        addAnimalForm.addEventListener("submit", (e) => {
            e.preventDefault();

            if (!Security.isAdmin()) {
                Security.log("AUTH", "Admin required to add animals");
                globalFeedback.style.color = "#d32f2f";
                globalFeedback.textContent = "Admin login required to add animals.";
                updateAdminUI();
                return;
            }
            // One more validation, just in case.
            const isNameValid = validateField(nameInput, nameFeedback, REGEX_PATTERNS.name, "Name must start with a capital letter and contain only letters (min 2 chars).");
            const isSpeciesValid = validateField(speciesInput, speciesFeedback, REGEX_PATTERNS.species, "Species must start with a capital letter and contain only letters (min 2 chars).");
            const isHealthValid = validateField(healthInput, healthFeedback, REGEX_PATTERNS.health, "Please enter a valid status (Healthy, Good, Excellent, Fair, Sick).");
            const isBirthValid = validateBirthDate();

           if (isNameValid && isSpeciesValid && isHealthValid && isBirthValid) {
                const newAnimalData = {
                    id: Date.now(),
                    name: nameInput.value.trim(),
                    species: speciesInput.value.trim(),
                    health: healthInput.value.trim(),
                    status: "closed",
                    birthDate: birthInput.value || null
                };

                Zoo.addAnimal(newAnimalData);
                UI.renderAnimals(container, coor.longitude, coor.latitude);
                globalFeedback.style.color = "#2E7D32";
                globalFeedback.textContent = `Success, ${newAnimalData.name} the ${newAnimalData.species} was added to the zoo.`;

                // Reset form
                addAnimalForm.reset();
                [nameInput, speciesInput, healthInput, birthInput].forEach(el => el.classList.remove("valid", "invalid"));
                [nameFeedback, speciesFeedback, healthFeedback, birthFeedback].forEach(el => el.textContent = "");
                
            } else {
                // Failure
                globalFeedback.style.color = "#d32f2f";
                globalFeedback.textContent = "Please fix form errors before submitting.";
            }
        });
    }



        // Part 3: Geolocation Implementation
    const initGeolocation = () => {
        if ("geolocation" in navigator) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const { latitude, longitude } = position.coords;
                    coor = { latitude, longitude };
                    console.log(`Visitor located at: ${latitude}, ${longitude}`);
                    UI.renderAnimals(container,longitude,latitude);
                },
                () => {
                    Security.log("GEO_ERROR", "User denied location access");
                }
            );
        }
    };

    // PART 3: Push Notification Request Capability
    const initNotifications = async () => {
        if ('Notification' in window) {
            let permission = Notification.permission;
            if (permission === 'default') {
                permission = await Notification.requestPermission();
            }
            if (permission === 'granted') {
                console.log("Push notifications permitted.");
            } else {
                Security.log("NOTIFICATION_DENIED", "User blocked notifications.");
            }
        }
    };

    initNotifications();

    initGeolocation();

    // 2. Load Animal Data via AJAX
    const apiAnimals = await API.fetchAnimals();
    apiAnimals.forEach(Zoo.addAnimal);
    UI.renderAnimals(container,coor.longitude,coor.latitude);

    // 3. Initialize Dashboard
    const adminPanel = document.getElementById("admin-panel");
    if (adminPanel) {
        Admin.initDashboard(adminPanel);
    }

    // 4. Handle Membership Form
    const memberForm = document.getElementById("membership-form");
    memberForm?.addEventListener("submit", (e) => {
        e.preventDefault();
        
        const memberData = {
            name: document.getElementById("member-name").value,
            email: document.getElementById("member-email").value,
            type: document.getElementById("member-type").value
        };

        Zoo.addMember(memberData);
        
        feedback.textContent = `Success: ${memberData.name} registered!`;
        memberForm.reset();
        
        // Update dashboard to reflect new visitor count
        if (adminPanel) Admin.initDashboard(adminPanel);
    });

    // 5. Handle Booking Form
    const bookingForm = document.getElementById("booking-form");
    bookingForm?.addEventListener("submit", (e) => {
        e.preventDefault();
        
        const bookingData = {
            visitor: document.getElementById("visitor-name").value,
            animal: document.getElementById("animal-select").value,
            time: document.getElementById("booking-time").value
        };

        Zoo.addBooking(bookingData);
        feedback.textContent = `Encounter booked for ${bookingData.visitor}!`;
        bookingForm.reset();
    });

    // 6. Health Modal Logic
    const saveBtn = document.getElementById("save-health-btn");
    const cancelBtn = document.getElementById("cancel-health-btn");
    const input = document.getElementById("health-input");

    const fundModal = document.getElementById("fund-modal");
    const fundError = document.getElementById("fund-error");

    document.getElementById("fund-save-btn")?.addEventListener("click", () => {
        const { index, mode } = Zoo.state.fundAction ?? {};
        if (index === undefined) return;

        const animal = Zoo.getAnimals()[index];
        const amount = parseFloat(document.getElementById("fund-amount").value);
        const note = Security.sanitize(document.getElementById("fund-note").value.trim());

        try {
            if (mode === "donate") animal.fund.deposit(amount);
            else animal.fund.withdraw(amount, Security.isAdmin());

            Security.log("FUND_OK", `${mode} $${amount} on ${animal.name}. Note: ${note}`);
            Zoo.saveFunds();
            fundModal.classList.add("hidden");
            UI.renderAnimals(container, coor.longitude, coor.latitude);
        } catch (err) {
            if (err instanceof ValueError) {
                Security.log("FUND_REJECTED", err.message); // logged, no crash
                fundError.textContent = err.message;
            } else {
                throw err;
            }
        }
    });

    document.getElementById("fund-cancel-btn")?.addEventListener("click", () => {
        fundModal.classList.add("hidden");
    });

    saveBtn?.addEventListener("click", () => {
        Admin.saveHealthUpdate(input.value);
        document.getElementById("health-modal").classList.add("hidden");
        UI.renderAnimals(container, coor.longitude, coor.latitude);
    });

    cancelBtn?.addEventListener("click", () => {
        document.getElementById("health-modal").classList.add("hidden");
    });
    setTimeout(() => {
        runZooTests();
        runFundTests();
    }, 1000);
});



function runZooTests() {
    console.log("--- Zoo Tests ---");
    const testResults = [];

    function assert(testName, condition) {
        const result = condition ? "PASS (Green)" : "FAIL (Red)";
        testResults.push({ Test: testName, Result: result });
    }

    // TEST 1
   try {
        Zoo.addAnimal({ id: 99, name: "TestLion", species: "Lion", health: "Healthy", status: "open" });
        assert("Test 1: Valid Animal Creation", true);
    } catch (e) {
        assert("Test 1: Valid Animal Creation", false);
    }
    const testIndex = Zoo.getAnimals().findIndex(a => a.id === 99);
    if (testIndex !== -1) Zoo.getAnimals().splice(testIndex, 1);

    // TEST 2
    const maliciousInput = "<script>alert('hack')</script>";
    const sanitizedOutput = Security.sanitize(maliciousInput);
    assert("Test 2: XSS Input Sanitization", sanitizedOutput === "&lt;script&gt;alert(&#39;hack&#39;)&lt;/script&gt;");

    // TEST 3
    const token = Security.generateCSRFToken();
    assert("Test 3: CSRF Token Exists", token !== null && token.length > 0);

    console.table(testResults);
    console.log("--- Tests Complete ---");
}

