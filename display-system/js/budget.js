(function () {
    var page = document.body.getAttribute("data-budget");
    var storeKey = "kerri-budget-" + page;

    function money(value) {
        var rounded = Math.round(value);
        return "₹" + rounded.toLocaleString("en-IN");
    }

    function lakh(value) {
        return "₹" + (value / 100000).toFixed(2) + " lakh";
    }

    function numberValue(input) {
        var value = parseFloat(input.value);
        return isFinite(value) ? value : 0;
    }

    function loadState() {
        try { return JSON.parse(localStorage.getItem(storeKey) || "null"); }
        catch (err) { return null; }
    }

    function collectState() {
        var state = { fields: {}, notes: {} };
        document.querySelectorAll("[data-store]").forEach(function (field) {
            state.fields[field.id] = field.value;
        });
        document.querySelectorAll(".budget-row").forEach(function (row) {
            state.fields[row.id] = {
                item: row.querySelector(".item-name").value,
                qty: row.querySelector(".qty").value,
                rate: row.querySelector(".rate").value,
                purpose: row.querySelector(".purpose").value
            };
        });
        document.querySelectorAll(".visit-note").forEach(function (note) {
            state.notes[note.id] = note.value;
        });
        return state;
    }

    function saveState() {
        localStorage.setItem(storeKey, JSON.stringify(collectState()));
    }

    function applyState(state) {
        if (!state) return;
        Object.keys(state.fields || {}).forEach(function (id) {
            var value = state.fields[id];
            var field = document.getElementById(id);
            if (field && typeof value === "string") {
                field.value = value;
                return;
            }
            var row = document.getElementById(id);
            if (!row || !value) return;
            row.querySelector(".item-name").value = value.item;
            row.querySelector(".qty").value = value.qty;
            row.querySelector(".rate").value = value.rate;
            row.querySelector(".purpose").value = value.purpose;
        });
        Object.keys(state.notes || {}).forEach(function (id) {
            var note = document.getElementById(id);
            if (note) note.value = state.notes[id];
        });
    }

    function applyScale() {
        var lines = numberValue(document.getElementById("lineCount"));
        var route = numberValue(document.getElementById("routeMetres"));
        var drop = document.getElementById("dropMetres");
        var dropMetres = drop ? numberValue(drop) : 0;
        document.querySelectorAll(".budget-row").forEach(function (row) {
            var rule = row.getAttribute("data-qty-rule");
            var qtyInput = row.querySelector(".qty");
            if (rule === "pcs") qtyInput.value = String(1 + (2 * lines));
            if (rule === "per-line") qtyInput.value = String(lines);
            if (rule === "ups") qtyInput.value = String(1 + lines);
            if (rule === "converters") qtyInput.value = String(2 * lines);
            if (rule === "route") qtyInput.value = String(lines * route);
            if (rule === "lan-drop") qtyInput.value = String((1 + (2 * lines)) * dropMetres);
        });
    }

    function rowAmount(row) {
        return numberValue(row.querySelector(".qty")) * numberValue(row.querySelector(".rate"));
    }

    function sumTable(tableId) {
        var total = 0;
        document.querySelectorAll("#" + tableId + " .budget-row").forEach(function (row) {
            var amount = rowAmount(row);
            row.querySelector(".amount").textContent = money(amount);
            total += amount;
        });
        return total;
    }

    function recalc() {
        var hardware = sumTable("hardwareTable");
        var services = sumTable("servicesTable");
        var direct = hardware + services;
        var contingencyPct = numberValue(document.getElementById("contingencyPct"));
        var gstPct = numberValue(document.getElementById("gstPct"));
        var contingency = direct * contingencyPct / 100;
        var beforeGst = direct + contingency;
        var gst = beforeGst * gstPct / 100;
        var total = beforeGst + gst;
        var rounded = Math.ceil(total / 100000) * 100000;

        document.getElementById("hardwareTotal").textContent = money(hardware) + " before GST";
        document.getElementById("servicesTotal").textContent = money(services) + " before GST";
        document.getElementById("sumHardware").textContent = money(hardware);
        document.getElementById("sumServices").textContent = money(services);
        document.getElementById("sumDirect").textContent = money(direct);
        document.getElementById("sumContingency").textContent = money(contingency);
        document.getElementById("sumBeforeGst").textContent = money(beforeGst);
        document.getElementById("sumGst").textContent = money(gst);
        document.getElementById("sumTotal").textContent = money(total);
        document.getElementById("sumRounded").textContent = money(rounded);
        document.getElementById("statTotal").textContent = lakh(rounded);
        document.getElementById("statBeforeGst").textContent = lakh(beforeGst);
        document.getElementById("statDirect").textContent = lakh(direct);
        document.getElementById("statContingency").textContent = lakh(contingency);
        saveState();
    }

    applyState(loadState());

    document.getElementById("lineCount").addEventListener("input", function () {
        applyScale();
        recalc();
    });
    document.getElementById("routeMetres").addEventListener("input", function () {
        applyScale();
        recalc();
    });
    var dropInput = document.getElementById("dropMetres");
    if (dropInput) {
        dropInput.addEventListener("input", function () {
            applyScale();
            recalc();
        });
    }

    document.querySelectorAll("input, textarea").forEach(function (field) {
        field.addEventListener("input", recalc);
    });

    document.getElementById("printBtn").addEventListener("click", function () {
        window.print();
    });
    document.getElementById("resetBtn").addEventListener("click", function () {
        if (!confirm("Restore the original planning figures on this page?")) return;
        localStorage.removeItem(storeKey);
        location.reload();
    });

    recalc();
})();
