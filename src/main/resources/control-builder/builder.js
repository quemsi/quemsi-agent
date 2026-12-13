(function () {
  const cfg = window.__BUILDER__ || {};
  const mode = cfg.mode || "CLEAR_TABLES";
  const isDrop = mode === "DROP_TABLES";
  const isMask = mode === "MASK_COLUMNS";
  const isSeq = mode === "UP" + "DATE_SEQUENCES";
  const isSubset = mode === "SUBSET";
  const isUpsert = mode === "UPSERT";
  const isBrowse = mode === "BROWSE";

  const els = {
    title: document.getElementById("title"),
    allLabel: document.getElementById("allLabel"),
    allHint: document.getElementById("allHint"),
    datasource: document.getElementById("datasource"),
    schemas: document.getElementById("schemas"),
    schemasWrap: document.getElementById("schemasWrap"),
    schemasLabel: document.getElementById("schemasLabel"),
    tablesMode: document.getElementById("tablesMode"),
    maskMode: document.getElementById("maskMode"),
    seqMode: document.getElementById("seqMode"),
    subsetMode: document.getElementById("subsetMode"),
    browseMode: document.getElementById("browseMode"),
    status: document.getElementById("status"),
    list: document.getElementById("list"),
    listBody: document.getElementById("listBody"),
    filter: document.getElementById("filter"),
    clearAll: document.getElementById("clearAll"),
    selectAll: document.getElementById("selectAll"),
    clearSelection: document.getElementById("clearSelection"),
    apply: document.getElementById("apply"),
    cancel: document.getElementById("cancel"),
    maskStatus: document.getElementById("maskStatus"),
    maskTableFilter: document.getElementById("maskTableFilter"),
    maskTableList: document.getElementById("maskTableList"),
    maskTableTitle: document.getElementById("maskTableTitle"),
    maskSelectAllWrap: document.getElementById("maskSelectAllWrap"),
    maskSelectAllCols: document.getElementById("maskSelectAllCols"),
    maskColumnFilter: document.getElementById("maskColumnFilter"),
    maskColumnList: document.getElementById("maskColumnList"),
    maskSelectionSummary: document.getElementById("maskSelectionSummary"),
    maskClearSelection: document.getElementById("maskClearSelection"),
    seqStatus: document.getElementById("seqStatus"),
    seqFilter: document.getElementById("seqFilter"),
    seqList: document.getElementById("seqList"),
    seqTableFilter: document.getElementById("seqTableFilter"),
    seqTableList: document.getElementById("seqTableList"),
    seqColumnTitle: document.getElementById("seqColumnTitle"),
    seqColumnFilter: document.getElementById("seqColumnFilter"),
    seqColumnList: document.getElementById("seqColumnList"),
    seqSelectionSummary: document.getElementById("seqSelectionSummary"),
    seqClearSelection: document.getElementById("seqClearSelection"),
    subsetStatus: document.getElementById("subsetStatus"),
    subsetTableFilter: document.getElementById("subsetTableFilter"),
    subsetTableList: document.getElementById("subsetTableList"),
    subsetAddAll: document.getElementById("subsetAddAll"),
    subsetTableTitle: document.getElementById("subsetTableTitle"),
    subsetWorkbench: document.getElementById("subsetWorkbench"),
    subsetEntireTable: document.getElementById("subsetEntireTable"),
    subsetLimit: document.getElementById("subsetLimit"),
    subsetSeedLimitWrap: document.getElementById("subsetSeedLimitWrap"),
    subsetWhere: document.getElementById("subsetWhere"),
    subsetBrowseApply: document.getElementById("subsetBrowseApply"),
    subsetAddDriver: document.getElementById("subsetAddDriver"),
    subsetBrowseStatus: document.getElementById("subsetBrowseStatus"),
    subsetGridHead: document.getElementById("subsetGridHead"),
    subsetGridBody: document.getElementById("subsetGridBody"),
    subsetPager: document.getElementById("subsetPager"),
    subsetPrevPage: document.getElementById("subsetPrevPage"),
    subsetNextPage: document.getElementById("subsetNextPage"),
    subsetPageLabel: document.getElementById("subsetPageLabel"),
    subsetPageSize: document.getElementById("subsetPageSize"),
    subsetDriversList: document.getElementById("subsetDriversList"),
    subsetPreviewStatus: document.getElementById("subsetPreviewStatus"),
    subsetPreviewList: document.getElementById("subsetPreviewList"),
    browseStatus: document.getElementById("browseStatus"),
    browseFilter: document.getElementById("browseFilter"),
    browseTree: document.getElementById("browseTree"),
    browseDetailTitle: document.getElementById("browseDetailTitle"),
    browseDetailBody: document.getElementById("browseDetailBody"),
    browseRowsSection: document.getElementById("browseRowsSection"),
    browseRowsBanner: document.getElementById("browseRowsBanner"),
    browseRowsControls: document.getElementById("browseRowsControls"),
    browseWhere: document.getElementById("browseWhere"),
    browseRowsApply: document.getElementById("browseRowsApply"),
    browseRowsStatus: document.getElementById("browseRowsStatus"),
    browseGridHead: document.getElementById("browseGridHead"),
    browseGridBody: document.getElementById("browseGridBody"),
    browsePager: document.getElementById("browsePager"),
    browsePrevPage: document.getElementById("browsePrevPage"),
    browseNextPage: document.getElementById("browseNextPage"),
    browsePageLabel: document.getElementById("browsePageLabel"),
    browsePageSize: document.getElementById("browsePageSize"),
  };

  els.datasource.textContent = cfg.datasource || "—";
  const draft = cfg.draft || {};

  function setSchemas(list) {
    if (!els.schemasWrap || !els.schemas) {
      return;
    }
    const schemas = (Array.isArray(list) ? list : [])
      .map((s) => String(s || "").trim())
      .filter(Boolean);
    if (!schemas.length) {
      els.schemasWrap.hidden = true;
      els.schemas.textContent = "";
      return;
    }
    els.schemas.textContent = schemas.join(", ");
    if (els.schemasLabel) {
      els.schemasLabel.textContent = schemas.length === 1 ? "Schema" : "Schemas";
    }
    els.schemasWrap.hidden = false;
  }

  function setStatus(el, msg, isError) {
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle("error", !!isError);
  }

  function authQuery() {
    return (
      "sessionId=" +
      encodeURIComponent(cfg.sessionId) +
      "&token=" +
      encodeURIComponent(cfg.token)
    );
  }

  async function postApply(config) {
    els.apply.disabled = true;
    try {
      const res = await fetch("/control/builder/api/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: cfg.sessionId,
          token: cfg.token,
          config,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.messageId || "Apply failed (" + res.status + ")");
      }
      if (window.opener && !window.opener.closed) {
        try {
          window.opener.postMessage(
            {
              type: "quemsi-builder-done",
              sessionId: cfg.sessionId,
              mode: mode,
              resultConfig: config,
            },
            "*"
          );
        } catch (ignore) {}
        window.close();
        return;
      }
      if (data.redirectUrl) {
        window.location.href = data.redirectUrl;
        return;
      }
      window.close();
    } catch (e) {
      setStatus(
        isMask
          ? els.maskStatus
          : isSeq
            ? els.seqStatus
            : isSubset
              ? els.subsetStatus
              : isBrowse
                ? els.browseStatus
                : els.status,
        e.message || String(e),
        true
      );
      els.apply.disabled = false;
    }
  }

  async function doCancel() {
    try {
      await fetch("/control/builder/api/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: cfg.sessionId, token: cfg.token }),
      });
    } catch (ignore) {}
    if (window.opener && !window.opener.closed) {
      try {
        window.opener.postMessage(
          { type: "quemsi-builder-cancelled", sessionId: cfg.sessionId },
          "*"
        );
      } catch (ignore) {}
      window.close();
      return;
    }
    const returnUrl = (window.__BUILDER__ && window.__BUILDER__.returnUrl) || null;
    if (returnUrl) {
      window.location.href = returnUrl;
      return;
    }
    window.close();
  }

  els.cancel.addEventListener("click", doCancel);

  /* ---------- ClearTables / DropTables / Upsert ---------- */
  function initTablesMode() {
    if (isUpsert) {
      document.title = "Upsert tables — Quemsi Agent";
      els.title.textContent = "Upsert tables";
      const allToggle = els.clearAll?.closest(".all-toggle");
      if (allToggle) allToggle.hidden = true;
      els.clearAll.checked = false;
      els.allHint.hidden = false;
      els.allHint.textContent =
        "Select tables to promote from the backup. At least one table is required; “all tables” is not allowed.";
    } else {
      document.title = (isDrop ? "DropTables" : "ClearTables") + " — Quemsi Agent";
      els.title.textContent = isDrop ? "Drop tables" : "Clear tables";
      els.allLabel.textContent = isDrop
        ? "Drop all (tables, views, sequences, …)"
        : "Clear all tables";
      if (isDrop) {
        els.allHint.hidden = false;
        els.allHint.textContent =
          "When “Drop all” is on, the step also removes views, sequences, triggers, functions, and related schema objects at runtime.";
      }
    }
    els.tablesMode.hidden = false;
    document.querySelector(".wrap")?.classList.add("tables-wide");

    let tables = [];
    const selected = new Set();

    if (!isUpsert && draft.all === true) {
      els.clearAll.checked = true;
    }
    if (Array.isArray(draft.tables)) {
      draft.tables.forEach((t) => selected.add(String(t)));
    }
    if (isUpsert) {
      els.apply.disabled = selected.size === 0;
    }

    function visibleNames() {
      const q = (els.filter.value || "").trim().toLowerCase();
      return tables
        .filter((name) => !q || name.toLowerCase().includes(q))
        .slice()
        .sort((a, b) =>
          String(a).localeCompare(String(b), undefined, { sensitivity: "base", numeric: true })
        );
    }

    function syncSelectAllCheckbox() {
      const visible = visibleNames();
      if (!visible.length) {
        els.selectAll.checked = false;
        els.selectAll.indeterminate = false;
        return;
      }
      const selectedVisible = visible.filter((name) => selected.has(name)).length;
      els.selectAll.checked = selectedVisible === visible.length;
      els.selectAll.indeterminate = selectedVisible > 0 && selectedVisible < visible.length;
    }

    function syncAllMode() {
      if (isUpsert) {
        els.list.classList.toggle("disabled", false);
        els.clearSelection.disabled = false;
        els.filter.disabled = false;
        els.selectAll.disabled = false;
        return;
      }
      const all = els.clearAll.checked;
      els.list.classList.toggle("disabled", all);
      els.clearSelection.disabled = all;
      els.filter.disabled = all;
      els.selectAll.disabled = all;
    }

    function syncApplyEnabled() {
      if (isUpsert) {
        els.apply.disabled = selected.size === 0;
      }
    }

    function updateStatusCount() {
      setStatus(els.status, tables.length + " table(s) · " + selected.size + " selected");
      syncApplyEnabled();
    }

    function render() {
      const q = (els.filter.value || "").trim().toLowerCase();
      els.listBody.innerHTML = "";
      const sorted = tables.slice().sort((a, b) =>
        String(a).localeCompare(String(b), undefined, { sensitivity: "base", numeric: true })
      );
      sorted.forEach((name) => {
        const row = document.createElement("label");
        row.className = "row";
        if (q && !name.toLowerCase().includes(q)) {
          row.classList.add("hidden");
        }
        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.value = name;
        cb.checked = selected.has(name);
        cb.addEventListener("change", () => {
          if (cb.checked) selected.add(name);
          else selected.delete(name);
          syncSelectAllCheckbox();
          updateStatusCount();
        });
        const span = document.createElement("span");
        span.textContent = name;
        row.appendChild(cb);
        row.appendChild(span);
        els.listBody.appendChild(row);
      });
      els.list.hidden = false;
      syncSelectAllCheckbox();
      syncAllMode();
      updateStatusCount();
    }

    els.filter.addEventListener("input", render);
    els.clearAll.addEventListener("change", syncAllMode);
    els.selectAll.addEventListener("change", () => {
      const visible = visibleNames();
      if (els.selectAll.checked) {
        visible.forEach((name) => selected.add(name));
      } else {
        visible.forEach((name) => selected.delete(name));
      }
      render();
    });
    els.clearSelection.addEventListener("click", () => {
      selected.clear();
      render();
    });
    els.apply.addEventListener("click", () => {
      if (isUpsert) {
        if (!selected.size) return;
        postApply({ tables: Array.from(selected) });
        return;
      }
      postApply({
        all: !!els.clearAll.checked,
        tables: els.clearAll.checked ? [] : Array.from(selected),
      });
    });

    (async function loadTables() {
      try {
        const res = await fetch("/control/builder/api/tables?" + authQuery());
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.messageId || "Failed to load tables (" + res.status + ")");
        }
        const data = await res.json();
        tables = Array.isArray(data.tables) ? data.tables : [];
        setSchemas(data.schemas);
        render();
      } catch (e) {
        setStatus(els.status, e.message || String(e), true);
      }
    })();
  }

  /* ---------- MaskColumns ---------- */
  function initMaskMode() {
    document.title = "MaskColumns — Quemsi Agent";
    els.title.textContent = "Mask columns";
    els.allHint.hidden = false;
    els.allHint.textContent =
      "Pick tables and columns from the live schema. Nested Mongo field paths can still be added manually in the flow editor.";
    els.maskMode.hidden = false;
    document.querySelector(".wrap")?.classList.add("mask-wide");

    let tables = [];
    /** key: schema\\0table\\0column */
    const selected = new Map();
    let activeTable = null;
    let activeMeta = { schema: "", name: "", columns: [] };
    const columnCache = new Map();

    if (Array.isArray(draft.columns)) {
      draft.columns.forEach((c) => {
        if (!c || !c.table || !c.column) return;
        const schema = c.schema != null ? String(c.schema) : "";
        const table = String(c.table);
        const column = String(c.column);
        selected.set(selKey(schema, table, column), { schema, table, column });
      });
    }

    function selKey(schema, table, column) {
      return String(schema || "") + "\0" + table + "\0" + column;
    }

    function splitQualified(qualified) {
      const i = qualified.indexOf(".");
      if (i < 0) return { schema: "", name: qualified };
      return { schema: qualified.slice(0, i), name: qualified.slice(i + 1) };
    }

    function countForTable(qualified) {
      const parts = splitQualified(qualified);
      let n = 0;
      selected.forEach((v) => {
        if (v.table === parts.name && String(v.schema || "") === String(parts.schema || "")) n += 1;
      });
      return n;
    }

    function updateSummary() {
      els.maskSelectionSummary.textContent = selected.size + " column(s) selected";
    }

    function renderTables() {
      const q = (els.maskTableFilter.value || "").trim().toLowerCase();
      els.maskTableList.innerHTML = "";
      tables.forEach((qualified) => {
        if (q && !qualified.toLowerCase().includes(q)) return;
        const row = document.createElement("div");
        row.className = "row table-item" + (activeTable === qualified ? " active" : "");
        row.tabIndex = 0;
        const span = document.createElement("span");
        span.textContent = qualified;
        const badge = document.createElement("span");
        badge.className = "badge";
        const n = countForTable(qualified);
        badge.textContent = n ? n + " selected" : "";
        row.appendChild(span);
        row.appendChild(badge);
        row.addEventListener("click", () => selectTable(qualified));
        row.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            selectTable(qualified);
          }
        });
        els.maskTableList.appendChild(row);
      });
      updateSummary();
    }

    async function selectTable(qualified) {
      activeTable = qualified;
      renderTables();
      try {
        if (columnCache.has(qualified)) {
          activeMeta = columnCache.get(qualified);
          renderColumns();
          return;
        }
        setStatus(els.maskStatus, "Loading columns for " + qualified + "…");
        const res = await fetch(
          "/control/builder/api/columns?" + authQuery() + "&table=" + encodeURIComponent(qualified)
        );
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.messageId || "Failed to load columns (" + res.status + ")");
        }
        const data = await res.json();
        activeMeta = {
          schema: data.schema != null ? String(data.schema) : splitQualified(qualified).schema,
          name: data.name != null ? String(data.name) : splitQualified(qualified).name,
          columns: Array.isArray(data.columns) ? data.columns : [],
        };
        columnCache.set(qualified, activeMeta);
        setStatus(els.maskStatus, tables.length + " table(s)");
        renderColumns();
      } catch (e) {
        setStatus(els.maskStatus, e.message || String(e), true);
      }
    }

    function selectionParts() {
      if (activeMeta && activeMeta.name) {
        return { schema: activeMeta.schema || "", name: activeMeta.name };
      }
      return splitQualified(activeTable || "");
    }

    function syncColSelectAll() {
      const q = (els.maskColumnFilter.value || "").trim().toLowerCase();
      const visible = (activeMeta.columns || []).filter((c) => !q || c.toLowerCase().includes(q));
      if (!visible.length) {
        els.maskSelectAllCols.checked = false;
        els.maskSelectAllCols.indeterminate = false;
        return;
      }
      const parts = selectionParts();
      let selectedVisible = 0;
      visible.forEach((col) => {
        if (selected.has(selKey(parts.schema, parts.name, col))) selectedVisible += 1;
      });
      els.maskSelectAllCols.checked = selectedVisible === visible.length;
      els.maskSelectAllCols.indeterminate = selectedVisible > 0 && selectedVisible < visible.length;
    }

    function renderColumns() {
      els.maskColumnList.innerHTML = "";
      if (!activeTable) {
        els.maskTableTitle.textContent = "Select a table";
        els.maskSelectAllWrap.hidden = true;
        els.maskColumnFilter.disabled = true;
        return;
      }
      els.maskTableTitle.textContent = activeTable;
      els.maskSelectAllWrap.hidden = false;
      els.maskColumnFilter.disabled = false;
      const q = (els.maskColumnFilter.value || "").trim().toLowerCase();
      const parts = selectionParts();
      (activeMeta.columns || []).forEach((col) => {
        if (q && !col.toLowerCase().includes(q)) return;
        const row = document.createElement("label");
        row.className = "row";
        const cb = document.createElement("input");
        cb.type = "checkbox";
        const key = selKey(parts.schema, parts.name, col);
        cb.checked = selected.has(key);
        cb.addEventListener("change", () => {
          if (cb.checked) {
            selected.set(key, { schema: parts.schema, table: parts.name, column: col });
          } else {
            selected.delete(key);
          }
          syncColSelectAll();
          renderTables();
          updateSummary();
        });
        const span = document.createElement("span");
        span.textContent = col;
        row.appendChild(cb);
        row.appendChild(span);
        els.maskColumnList.appendChild(row);
      });
      syncColSelectAll();
      updateSummary();
    }

    els.maskTableFilter.addEventListener("input", renderTables);
    els.maskColumnFilter.addEventListener("input", renderColumns);
    els.maskSelectAllCols.addEventListener("change", () => {
      if (!activeTable) return;
      const q = (els.maskColumnFilter.value || "").trim().toLowerCase();
      const parts = selectionParts();
      const visible = (activeMeta.columns || []).filter((c) => !q || c.toLowerCase().includes(q));
      visible.forEach((col) => {
        const key = selKey(parts.schema, parts.name, col);
        if (els.maskSelectAllCols.checked) {
          selected.set(key, { schema: parts.schema, table: parts.name, column: col });
        } else {
          selected.delete(key);
        }
      });
      renderColumns();
      renderTables();
    });
    els.maskClearSelection.addEventListener("click", () => {
      selected.clear();
      renderColumns();
      renderTables();
    });
    els.apply.addEventListener("click", () => {
      postApply({ columns: Array.from(selected.values()) });
    });

    (async function loadTables() {
      try {
        const res = await fetch("/control/builder/api/tables?" + authQuery());
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.messageId || "Failed to load tables (" + res.status + ")");
        }
        const data = await res.json();
        tables = Array.isArray(data.tables) ? data.tables : [];
        setSchemas(data.schemas);
        setStatus(els.maskStatus, tables.length + " table(s)");
        renderTables();
        if (tables.length) {
          await selectTable(tables[0]);
        }
      } catch (e) {
        setStatus(els.maskStatus, e.message || String(e), true);
      }
    })();
  }

  /* ---------- UpdateSequences ---------- */
  function initSeqMode() {
    document.title = "UpdateSequences — Quemsi Agent";
    els.title.textContent = "Update sequences";
    els.allHint.hidden = false;
    els.allHint.textContent =
      "Map each sequence to the table column that should drive its next value. Template-based updates stay in the flow editor.";
    els.seqMode.hidden = false;
    document.querySelector(".wrap")?.classList.add("seq-wide");

    let sequences = [];
    let tables = [];
    const selected = new Map();
    let activeSeq = null;
    let activeTable = null;
    let activeTableMeta = { schema: "", name: "", columns: [] };
    const columnCache = new Map();

    if (Array.isArray(draft.customMappings)) {
      draft.customMappings.forEach((m) => {
        if (!m || !m.sequence || !m.table || !m.column) return;
        const schema = m.schema != null ? String(m.schema) : "";
        const sequence = String(m.sequence);
        const table = String(m.table);
        const column = String(m.column);
        selected.set(mapKey(sequence, schema, table, column), {
          sequence,
          schema,
          table,
          column,
        });
      });
    }

    function mapKey(sequence, schema, table, column) {
      return [sequence, schema || "", table, column].join("\0");
    }

    function splitQualified(qualified) {
      const i = qualified.indexOf(".");
      if (i < 0) return { schema: "", name: qualified };
      return { schema: qualified.slice(0, i), name: qualified.slice(i + 1) };
    }

    function countForSeq(seq) {
      let n = 0;
      selected.forEach((v) => {
        if (v.sequence === seq.name && String(v.schema || "") === String(seq.schema || "")) n += 1;
      });
      return n;
    }

    function updateSummary() {
      els.seqSelectionSummary.textContent = selected.size + " mapping(s)";
    }

    function cmpName(a, b) {
      return String(a || "").localeCompare(String(b || ""), undefined, {
        sensitivity: "base",
        numeric: true,
      });
    }

    function renderSequences() {
      const q = (els.seqFilter.value || "").trim().toLowerCase();
      els.seqList.innerHTML = "";
      const sorted = sequences.slice().sort((a, b) =>
        cmpName(a.qualified || a.name, b.qualified || b.name)
      );
      sorted.forEach((seq) => {
        const label = seq.qualified || seq.name;
        if (q && !label.toLowerCase().includes(q)) return;
        const row = document.createElement("div");
        const active =
          activeSeq &&
          activeSeq.name === seq.name &&
          String(activeSeq.schema || "") === String(seq.schema || "");
        row.className = "row table-item" + (active ? " active" : "");
        row.tabIndex = 0;
        const span = document.createElement("span");
        span.textContent = label;
        const badge = document.createElement("span");
        badge.className = "badge";
        const n = countForSeq(seq);
        badge.textContent = n ? n + " mapped" : "";
        row.appendChild(span);
        row.appendChild(badge);
        row.addEventListener("click", () => {
          activeSeq = seq;
          renderSequences();
          renderColumns();
        });
        els.seqList.appendChild(row);
      });
      updateSummary();
    }

    function renderTables() {
      const q = (els.seqTableFilter.value || "").trim().toLowerCase();
      els.seqTableList.innerHTML = "";
      const sorted = tables.slice().sort(cmpName);
      sorted.forEach((qualified) => {
        if (q && !qualified.toLowerCase().includes(q)) return;
        const row = document.createElement("div");
        row.className = "row table-item" + (activeTable === qualified ? " active" : "");
        row.tabIndex = 0;
        const span = document.createElement("span");
        span.textContent = qualified;
        row.appendChild(span);
        row.addEventListener("click", () => selectTable(qualified));
        els.seqTableList.appendChild(row);
      });
    }

    function renderColumns() {
      els.seqColumnList.innerHTML = "";
      if (!activeTable) {
        els.seqColumnTitle.textContent = "Column";
        els.seqColumnFilter.disabled = true;
        return;
      }
      if (!activeSeq) {
        els.seqColumnTitle.textContent = "Select a sequence first";
        els.seqColumnFilter.disabled = true;
        return;
      }
      els.seqColumnTitle.textContent = activeTable + " → " + (activeSeq.qualified || activeSeq.name);
      els.seqColumnFilter.disabled = false;
      const q = (els.seqColumnFilter.value || "").trim().toLowerCase();
      const tableSchema = activeTableMeta.schema || "";
      const tableName = activeTableMeta.name || splitQualified(activeTable).name;
      const schema =
        activeSeq.schema != null && String(activeSeq.schema) !== ""
          ? String(activeSeq.schema)
          : tableSchema;
      const sortedCols = (activeTableMeta.columns || []).slice().sort(cmpName);
      sortedCols.forEach((col) => {
        if (q && !col.toLowerCase().includes(q)) return;
        const row = document.createElement("label");
        row.className = "row";
        const cb = document.createElement("input");
        cb.type = "checkbox";
        const key = mapKey(activeSeq.name, schema, tableName, col);
        cb.checked = selected.has(key);
        cb.addEventListener("change", () => {
          if (cb.checked) {
            selected.set(key, {
              sequence: activeSeq.name,
              schema: schema,
              table: tableName,
              column: col,
            });
          } else {
            selected.delete(key);
          }
          renderSequences();
          updateSummary();
        });
        const span = document.createElement("span");
        span.textContent = col;
        row.appendChild(cb);
        row.appendChild(span);
        els.seqColumnList.appendChild(row);
      });
      updateSummary();
    }

    async function selectTable(qualified) {
      activeTable = qualified;
      renderTables();
      try {
        if (columnCache.has(qualified)) {
          activeTableMeta = columnCache.get(qualified);
          renderColumns();
          return;
        }
        setStatus(els.seqStatus, "Loading columns for " + qualified + "…");
        const res = await fetch(
          "/control/builder/api/columns?" + authQuery() + "&table=" + encodeURIComponent(qualified)
        );
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.messageId || "Failed to load columns (" + res.status + ")");
        }
        const data = await res.json();
        activeTableMeta = {
          schema: data.schema != null ? String(data.schema) : splitQualified(qualified).schema,
          name: data.name != null ? String(data.name) : splitQualified(qualified).name,
          columns: Array.isArray(data.columns) ? data.columns : [],
        };
        columnCache.set(qualified, activeTableMeta);
        setStatus(
          els.seqStatus,
          sequences.length + " sequence(s) · " + tables.length + " table(s)"
        );
        renderColumns();
      } catch (e) {
        setStatus(els.seqStatus, e.message || String(e), true);
      }
    }

    els.seqFilter.addEventListener("input", renderSequences);
    els.seqTableFilter.addEventListener("input", renderTables);
    els.seqColumnFilter.addEventListener("input", renderColumns);
    els.seqClearSelection.addEventListener("click", () => {
      selected.clear();
      renderSequences();
      renderColumns();
      updateSummary();
    });
    els.apply.addEventListener("click", () => {
      postApply({ customMappings: Array.from(selected.values()) });
    });

    (async function load() {
      try {
        const [seqRes, tableRes] = await Promise.all([
          fetch("/control/builder/api/sequences?" + authQuery()),
          fetch("/control/builder/api/tables?" + authQuery()),
        ]);
        if (!seqRes.ok) {
          const body = await seqRes.json().catch(() => ({}));
          throw new Error(body.messageId || "Failed to load sequences (" + seqRes.status + ")");
        }
        if (!tableRes.ok) {
          const body = await tableRes.json().catch(() => ({}));
          throw new Error(body.messageId || "Failed to load tables (" + tableRes.status + ")");
        }
        const seqData = await seqRes.json();
        const tableData = await tableRes.json();
        sequences = Array.isArray(seqData.sequences) ? seqData.sequences : [];
        tables = Array.isArray(tableData.tables) ? tableData.tables : [];
        setSchemas(tableData.schemas);
        setStatus(
          els.seqStatus,
          sequences.length + " sequence(s) · " + tables.length + " table(s)"
        );
        if (!sequences.length) {
          setStatus(
            els.seqStatus,
            "No sequences found (MySQL/MongoDB do not use sequences).",
            true
          );
        }
        renderSequences();
        renderTables();
        if (sequences.length) {
          activeSeq = sequences[0];
          renderSequences();
        }
        if (tables.length) {
          await selectTable(tables[0]);
        }
      } catch (e) {
        setStatus(els.seqStatus, e.message || String(e), true);
      }
    })();
  }

  if (isMask) {
    initMaskMode();
  } else if (isSeq) {
    initSeqMode();
  } else if (isSubset) {
    initSubsetMode();
  } else if (isBrowse) {
    initBrowseMode();
  } else {
    initTablesMode();
  }

  /* ---------- Browse (read-only) ---------- */
  function initBrowseMode() {
    document.title = "Browse — Quemsi Agent";
    els.title.textContent = "Browse datasource";
    els.allHint.hidden = false;
    els.allHint.textContent =
      "Read-only peek at schema and sample rows. Close when done — nothing is written back to the flow.";
    els.browseMode.hidden = false;
    document.querySelector(".wrap")?.classList.add("browse-wide");
    els.apply.hidden = true;
    els.cancel.textContent = "Close";

    const liveFromCfg = (cfg.schemaSource || "DATASOURCE") !== "DATA_VERSION";
    let liveRows = liveFromCfg;
    let sourceType = "";
    /** @type {{kind:string,name:string}[]} */
    let objects = [];
    let active = null;
    let browsePage = 0;
    let browseTotal = 0;
    let browsePageSize = 50;
    let browseColumns = [];
    /** @type {Map<string, object>} */
    let statsByName = new Map();
    let lastDetail = null;

    function sortLocale(a, b) {
      return String(a).localeCompare(String(b), undefined, { sensitivity: "base", numeric: true });
    }

    function renderTree() {
      const q = (els.browseFilter.value || "").trim().toLowerCase();
      els.browseTree.innerHTML = "";
      const groups = [
        { kind: "table", label: "Tables" },
        { kind: "view", label: "Views" },
        { kind: "sequence", label: "Sequences" },
      ];
      groups.forEach((g) => {
        const items = objects
          .filter((o) => o.kind === g.kind)
          .filter((o) => !q || o.name.toLowerCase().includes(q))
          .slice()
          .sort((a, b) => sortLocale(a.name, b.name));
        if (!items.length && q) return;
        const header = document.createElement("div");
        header.className = "browse-group-header";
        header.textContent = g.label + " (" + items.length + ")";
        els.browseTree.appendChild(header);
        items.forEach((o) => {
          const row = document.createElement("button");
          row.type = "button";
          row.className = "row browse-tree-item";
          if (active && active.kind === o.kind && active.name === o.name) {
            row.classList.add("active");
          }
          const name = document.createElement("span");
          name.className = "browse-tree-name";
          name.textContent = o.name;
          row.appendChild(name);
          if (o.kind === "table") {
            const stat = statFor(o.name);
            const label = stat ? formatStatShort(stat) : "";
            if (label) {
              const meta = document.createElement("span");
              meta.className = "browse-tree-stat";
              meta.textContent = label;
              row.appendChild(meta);
            }
          }
          row.addEventListener("click", () => selectObject(o.kind, o.name));
          els.browseTree.appendChild(row);
        });
      });
    }

    function escapeHtml(s) {
      return String(s == null ? "" : s)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }

    function statFor(name) {
      if (!name) return null;
      return statsByName.get(name) || statsByName.get(String(name).toLowerCase()) || null;
    }

    function formatCount(n) {
      const v = Number(n);
      if (!Number.isFinite(v)) return "";
      if (Math.abs(v) >= 1e9) return (v / 1e9).toFixed(1).replace(/\.0$/, "") + "B";
      if (Math.abs(v) >= 1e6) return (v / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
      if (Math.abs(v) >= 1e3) return (v / 1e3).toFixed(1).replace(/\.0$/, "") + "k";
      return String(v);
    }

    function formatBytes(n) {
      const v = Number(n);
      if (!Number.isFinite(v) || v < 0) return "";
      const units = ["B", "KB", "MB", "GB", "TB"];
      let i = 0;
      let x = v;
      while (x >= 1024 && i < units.length - 1) {
        x /= 1024;
        i += 1;
      }
      const digits = x >= 10 || i === 0 ? 0 : 1;
      return x.toFixed(digits) + " " + units[i];
    }

    function formatStatShort(stat) {
      const rows = stat.exactRows != null ? stat.exactRows : stat.estimatedRows;
      const bytes = stat.writtenBytes != null ? stat.writtenBytes : stat.estimatedBytes;
      const estimated = stat.exactRows == null && stat.writtenBytes == null;
      const bits = [];
      if (rows != null) bits.push((estimated ? "~" : "") + formatCount(rows));
      if (bytes != null) bits.push((stat.writtenBytes == null && stat.estimatedBytes != null ? "~" : "") + formatBytes(bytes));
      return bits.join(" · ");
    }

    function renderDetail(detail) {
      lastDetail = detail;
      els.browseDetailTitle.textContent = detail.qualified || detail.name || "Object";
      const parts = [];
      const stat = detail.kind === "table" ? statFor(detail.qualified || detail.name) : null;
      if (stat) {
        const rows = stat.exactRows != null ? stat.exactRows : stat.estimatedRows;
        const bytes = stat.writtenBytes != null ? stat.writtenBytes : stat.estimatedBytes;
        const rowLabel = stat.exactRows != null ? "Rows" : "Estimated rows";
        const sizeLabel = stat.writtenBytes != null ? "Written size" : "Estimated size";
        parts.push("<dl class='browse-dl'>");
        if (rows != null) {
          parts.push("<dt>" + escapeHtml(rowLabel) + "</dt><dd>" + escapeHtml(formatCount(rows)) + "</dd>");
        }
        if (bytes != null) {
          parts.push("<dt>" + escapeHtml(sizeLabel) + "</dt><dd>" + escapeHtml(formatBytes(bytes)) + "</dd>");
        }
        if (stat.avgRowBytes != null) {
          parts.push("<dt>Avg row</dt><dd>" + escapeHtml(formatBytes(stat.avgRowBytes)) + "</dd>");
        }
        if (stat.suggestedBatchSize != null) {
          parts.push(
            "<dt>Suggested batch</dt><dd>" + escapeHtml(formatCount(stat.suggestedBatchSize)) + " rows</dd>"
          );
        }
        parts.push(
          "<dt>Primary key</dt><dd>" + (stat.hasPrimaryKey ? "Yes" : "No") + "</dd>"
        );
        parts.push("</dl>");
        if (stat.hint) {
          parts.push("<p class='meta'>" + escapeHtml(stat.hint) + "</p>");
        }
        if (liveRows) {
          parts.push(
            "<p class='meta'><button type='button' class='btn secondary' id='browseExactCount'>Exact count</button></p>"
          );
        }
      }
      if (detail.kind === "sequence") {
        parts.push("<dl class='browse-dl'>");
        [
          ["Schema", detail.schema],
          ["Name", detail.simpleName],
          ["Start", detail.startValue],
          ["Min", detail.minValue],
          ["Max", detail.maxValue],
          ["Increment", detail.incrementBy],
          ["Cycle", detail.cycle],
          ["Cache", detail.cacheSize],
          ["Last value", detail.lastValue],
        ].forEach(([k, v]) => {
          if (v === undefined || v === null || v === "") return;
          parts.push("<dt>" + escapeHtml(k) + "</dt><dd>" + escapeHtml(v) + "</dd>");
        });
        parts.push("</dl>");
        els.browseDetailBody.innerHTML = parts.join("");
        return;
      }
      if (detail.kind === "view" && detail.definition) {
        parts.push("<p class='meta'><strong>Definition</strong></p>");
        parts.push("<pre class='browse-pre'>" + escapeHtml(detail.definition) + "</pre>");
        if (detail.dependsOnViews && detail.dependsOnViews.length) {
          parts.push(
            "<p class='meta'>Depends on: " +
              escapeHtml(detail.dependsOnViews.join(", ")) +
              "</p>"
          );
        }
      }
      if (detail.pkColumns && detail.pkColumns.length) {
        parts.push(
          "<p class='meta'><strong>Primary key:</strong> " +
            escapeHtml(detail.pkColumns.join(", ")) +
            "</p>"
        );
      }
      if (detail.columns && detail.columns.length) {
        parts.push("<div class='browse-table-wrap'><table class='browse-meta-table'><thead><tr>");
        parts.push("<th>Column</th><th>Type</th><th>Nullable</th><th>Key</th></tr></thead><tbody>");
        detail.columns.forEach((c) => {
          const type = c.columnType || c.dataType || "";
          parts.push(
            "<tr><td>" +
              escapeHtml(c.name) +
              "</td><td>" +
              escapeHtml(type) +
              "</td><td>" +
              (c.nullable ? "YES" : "NO") +
              "</td><td>" +
              escapeHtml(c.columnKey || (c.identity ? "IDENTITY" : "")) +
              "</td></tr>"
          );
        });
        parts.push("</tbody></table></div>");
      } else if (detail.kind === "view" && !detail.columns) {
        parts.push("<p class='meta'>No column metadata in schema model for this view.</p>");
      }
      if (detail.foreignKeys && detail.foreignKeys.length) {
        parts.push("<p class='meta mt'><strong>Foreign keys</strong></p><ul class='browse-ul'>");
        detail.foreignKeys.forEach((fk) => {
          parts.push(
            "<li>" +
              escapeHtml(fk.srcTable) +
              " (" +
              escapeHtml((fk.srcColumns || []).join(", ")) +
              ") → " +
              escapeHtml(fk.refTable) +
              " (" +
              escapeHtml((fk.refColumns || []).join(", ")) +
              ")</li>"
          );
        });
        parts.push("</ul>");
      }
      if (detail.indexes && detail.indexes.length) {
        parts.push("<p class='meta mt'><strong>Indexes</strong></p><ul class='browse-ul'>");
        detail.indexes.forEach((idx) => {
          parts.push(
            "<li>" +
              escapeHtml(idx.name) +
              (idx.unique ? " (unique)" : "") +
              ": " +
              escapeHtml((idx.columns || []).join(", ")) +
              "</li>"
          );
        });
        parts.push("</ul>");
      }
      els.browseDetailBody.innerHTML = parts.join("") || "<p class='meta'>No details.</p>";
      const exactBtn = document.getElementById("browseExactCount");
      if (exactBtn && detail.kind === "table") {
        const tableName = detail.qualified || detail.name;
        exactBtn.addEventListener("click", () => loadExactCount(tableName, exactBtn));
      }
    }

    async function loadExactCount(tableName, button) {
      button.disabled = true;
      const previous = button.textContent;
      button.textContent = "Counting…";
      try {
        const res = await fetch(
          "/control/builder/api/table-count?" + authQuery() + "&table=" + encodeURIComponent(tableName)
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.messageId || "Count failed (" + res.status + ")");
        }
        const key = data.table || tableName;
        const existing = statFor(key) || statFor(tableName) || { table: key, source: "catalog" };
        const next = Object.assign({}, existing, {
          exactRows: data.exactRows,
          table: key,
        });
        statsByName.set(key, next);
        statsByName.set(String(key).toLowerCase(), next);
        renderTree();
        if (lastDetail) renderDetail(lastDetail);
      } catch (e) {
        button.disabled = false;
        button.textContent = previous;
        setStatus(els.browseRowsStatus, e.message || String(e), true);
      }
    }

    function clearGrid() {
      els.browseGridHead.innerHTML = "";
      els.browseGridBody.innerHTML = "";
      els.browsePager.hidden = true;
      setStatus(els.browseRowsStatus, "");
    }

    function renderGrid(data) {
      browseColumns = data.columns || [];
      browseTotal = data.totalCount != null ? Number(data.totalCount) : 0;
      browsePage = data.page != null ? Number(data.page) : 0;
      browsePageSize = data.pageSize != null ? Number(data.pageSize) : browsePageSize;
      els.browsePageSize.value = String(browsePageSize);

      const headRow = document.createElement("tr");
      browseColumns.forEach((col) => {
        const th = document.createElement("th");
        th.textContent = col;
        headRow.appendChild(th);
      });
      els.browseGridHead.innerHTML = "";
      els.browseGridHead.appendChild(headRow);

      els.browseGridBody.innerHTML = "";
      (data.rows || []).forEach((row) => {
        const tr = document.createElement("tr");
        (row.values || []).forEach((v) => {
          const td = document.createElement("td");
          td.textContent = v == null ? "" : String(v);
          tr.appendChild(td);
        });
        els.browseGridBody.appendChild(tr);
      });

      const unknownTotal = !Number.isFinite(browseTotal) || browseTotal < 0;
      els.browsePager.hidden = false;
      els.browsePrevPage.disabled = browsePage <= 0;
      if (unknownTotal) {
        els.browsePageLabel.textContent = "Page " + (browsePage + 1);
        els.browseNextPage.disabled = (data.rows || []).length < browsePageSize;
      } else {
        const totalPages = browsePageSize > 0 ? Math.max(1, Math.ceil(browseTotal / browsePageSize)) : 1;
        const estimateNote = data.totalEstimated ? " · estimated" : "";
        els.browsePageLabel.textContent =
          "Page " + (browsePage + 1) + " / " + totalPages + " · " + browseTotal + " row(s)" + estimateNote;
        els.browseNextPage.disabled = browsePage + 1 >= totalPages;
      }
      setStatus(
        els.browseRowsStatus,
        (data.rows || []).length + " row(s) on this page"
      );
    }

    async function loadRows() {
      if (!active || (active.kind !== "table" && active.kind !== "view")) {
        return;
      }
      if (!liveRows) {
        return;
      }
      setStatus(els.browseRowsStatus, "Loading rows…");
      try {
        const where = (els.browseWhere.value || "").trim();
        const res = await fetch("/control/builder/api/browse-rows", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId: cfg.sessionId,
            token: cfg.token,
            table: active.name,
            where: where || null,
            entireTable: !where,
            page: browsePage,
            pageSize: browsePageSize,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.messageId || "Browse failed (" + res.status + ")");
        }
        renderGrid(data);
      } catch (e) {
        clearGrid();
        setStatus(els.browseRowsStatus, e.message || String(e), true);
      }
    }

    async function selectObject(kind, name) {
      active = { kind, name };
      renderTree();
      els.browseDetailBody.innerHTML = "<p class='meta'>Loading…</p>";
      clearGrid();
      els.browseRowsSection.hidden = true;
      try {
        const res = await fetch(
          "/control/builder/api/object-detail?" +
            authQuery() +
            "&kind=" +
            encodeURIComponent(kind) +
            "&name=" +
            encodeURIComponent(name)
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.messageId || "Detail failed (" + res.status + ")");
        }
        renderDetail(data);
        if (kind === "table" || kind === "view") {
          els.browseRowsSection.hidden = false;
          if (!liveRows) {
            els.browseRowsBanner.hidden = false;
            els.browseRowsBanner.textContent =
              "Sample rows need a live datasource (archive schema is read-only).";
            els.browseRowsControls.hidden = true;
            els.browsePager.hidden = true;
          } else {
            els.browseRowsBanner.hidden = true;
            els.browseRowsControls.hidden = false;
            browsePage = 0;
            await loadRows();
          }
        }
      } catch (e) {
        els.browseDetailBody.innerHTML =
          "<p class='status error'>" + escapeHtml(e.message || String(e)) + "</p>";
      }
    }

    els.browseFilter.addEventListener("input", renderTree);
    els.browseRowsApply.addEventListener("click", () => {
      browsePage = 0;
      loadRows();
    });
    els.browsePrevPage.addEventListener("click", () => {
      if (browsePage > 0) {
        browsePage -= 1;
        loadRows();
      }
    });
    els.browseNextPage.addEventListener("click", () => {
      browsePage += 1;
      loadRows();
    });
    els.browsePageSize.addEventListener("change", () => {
      browsePageSize = parseInt(els.browsePageSize.value, 10) || 50;
      browsePage = 0;
      loadRows();
    });

    (async function load() {
      setStatus(els.browseStatus, "Loading schema…");
      try {
        const res = await fetch("/control/builder/api/objects?" + authQuery());
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.messageId || "Failed to load objects (" + res.status + ")");
        }
        liveRows = data.liveRows !== false && liveFromCfg;
        sourceType = data.sourceType ? String(data.sourceType) : "";
        if (els.browseWhere) {
          if (sourceType.toUpperCase() === "MONGODB") {
            els.browseWhere.placeholder = '{"status":"ACTIVE"}';
            els.browseWhere.title = "MongoDB JSON filter document (leave empty for all docs)";
          } else {
            els.browseWhere.placeholder = "t.status = 'FAILED'";
            els.browseWhere.title = "SQL WHERE fragment using alias t";
          }
        }
        objects = [];
        (data.tables || []).forEach((n) => objects.push({ kind: "table", name: n }));
        (data.views || []).forEach((n) => objects.push({ kind: "view", name: n }));
        (data.sequences || []).forEach((n) => objects.push({ kind: "sequence", name: n }));
        setSchemas(data.schemas);
        setStatus(
          els.browseStatus,
          objects.length +
            " object(s)" +
            (liveRows ? "" : " · schema only (no live rows)") +
            (sourceType ? " · " + sourceType : "")
        );
        renderTree();
        loadTableStats();
        const focusKind = (draft.focusKind || "table").toLowerCase();
        const focusTable = draft.focusTable ? String(draft.focusTable) : "";
        if (focusTable) {
          const match =
            objects.find((o) => o.kind === focusKind && o.name === focusTable) ||
            objects.find((o) => o.name === focusTable);
          if (match) {
            await selectObject(match.kind, match.name);
          }
        }
      } catch (e) {
        setStatus(els.browseStatus, e.message || String(e), true);
      }
    })();

    async function loadTableStats() {
      try {
        const res = await fetch("/control/builder/api/table-stats?" + authQuery());
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          return;
        }
        statsByName = new Map();
        (data.tables || []).forEach((stat) => {
          if (!stat || !stat.table) return;
          statsByName.set(stat.table, stat);
          statsByName.set(String(stat.table).toLowerCase(), stat);
        });
        renderTree();
        if (lastDetail && lastDetail.kind === "table") {
          renderDetail(lastDetail);
        }
        if (data.warning && els.browseStatus && !els.browseStatus.classList.contains("error")) {
          els.browseStatus.textContent = els.browseStatus.textContent + " · " + data.warning;
        }
      } catch (e) {
        /* schema stays usable when statistics are unavailable */
      }
    }
  }

  /* ---------- Subset ---------- */
  function initSubsetMode() {
    document.title = "Subset — Quemsi Agent";
    els.title.textContent = "Configure subset drivers";
    els.allHint.hidden = false;
    els.allHint.textContent =
      "Select a table to browse and add drivers. Click a table in Impact preview to inspect which planned rows are included and why (driver vs FK).";
    els.subsetMode.hidden = false;
    document.querySelector(".wrap")?.classList.add("subset-wide");

    let tables = [];
    let sourceType = "";
    /** @type {Array<{table:string,where?:string,limit?:number|null,entireTable?:boolean}>} */
    let drivers = [];
    let activeTable = null;
    /** @type {'browse'|'impact'} */
    let gridMode = "browse";
    let impactTable = null;
    /** @type {Array<object>} */
    let lastPreviewSummaries = [];
    /** @type {Set<string>} */
    let selectedKeys = new Set();
    let previewTimer = null;
    let browsePage = 0;
    let browseTotal = 0;
    let browsePageSize = 50;

    function applyFilterPlaceholder() {
      if (!els.subsetWhere) return;
      if (sourceType.toUpperCase() === "MONGODB") {
        els.subsetWhere.placeholder = '{"status":"ACTIVE","aircraft.size":{"$gt":100}}';
        els.subsetWhere.title = "MongoDB JSON filter document (leave empty when using selected rows / entire collection)";
      } else {
        els.subsetWhere.placeholder = "t.status = 'FAILED'";
        els.subsetWhere.title = "SQL WHERE fragment using alias t";
      }
    }

    if (Array.isArray(draft.drivers)) {
      drivers = draft.drivers
        .filter((d) => d && d.table)
        .map((d) => ({
          table: String(d.table),
          where: d.where != null ? String(d.where) : "",
          limit: d.limit != null && d.limit !== "" ? Number(d.limit) : null,
          entireTable: !!d.entireTable,
        }));
      sortDriversInPlace();
    }

    function driverIndexFor(table) {
      return drivers.findIndex((d) => d.table === table);
    }

    function syncEntireControls() {
      const entire = els.subsetEntireTable.checked;
      els.subsetWhere.disabled = entire;
      els.subsetLimit.disabled = entire;
      if (els.subsetSeedLimitWrap) {
        els.subsetSeedLimitWrap.style.opacity = entire ? "0.5" : "1";
      }
      els.subsetGridBody.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
        cb.disabled = entire;
        if (entire) cb.checked = false;
      });
      if (entire) selectedKeys.clear();
    }

    function cmpTableName(a, b) {
      return String(a || "").localeCompare(String(b || ""), undefined, {
        sensitivity: "base",
        numeric: true,
      });
    }

    function sortDriversInPlace() {
      drivers.sort((a, b) => cmpTableName(a.table, b.table));
    }

    function renderTables() {
      const q = (els.subsetTableFilter.value || "").trim().toLowerCase();
      els.subsetTableList.innerHTML = "";
      const sorted = tables.slice().sort(cmpTableName);
      sorted.forEach((name) => {
        if (q && !name.toLowerCase().includes(q)) return;
        const row = document.createElement("div");
        const has = driverIndexFor(name) >= 0;
        row.className =
          "row table-item" +
          (activeTable === name ? " active" : "") +
          (has ? " has-driver" : "");
        row.tabIndex = 0;
        const span = document.createElement("span");
        span.textContent = name;
        row.appendChild(span);
        if (has) {
          const badge = document.createElement("span");
          badge.className = "badge";
          badge.textContent = "driver";
          row.appendChild(badge);
        }
        row.addEventListener("click", () => selectTable(name));
        els.subsetTableList.appendChild(row);
      });
    }

    function selectTable(name) {
      gridMode = "browse";
      impactTable = null;
      activeTable = name;
      selectedKeys.clear();
      browsePage = 0;
      els.subsetTableTitle.textContent = name;
      els.subsetWorkbench.hidden = false;
      const existing = drivers[driverIndexFor(name)];
      els.subsetEntireTable.checked = !!(existing && existing.entireTable);
      els.subsetWhere.value = existing && !existing.entireTable ? existing.where || "" : "";
      els.subsetLimit.value =
        existing && existing.limit != null && !existing.entireTable ? String(existing.limit) : "";
      els.subsetGridHead.innerHTML = "";
      els.subsetGridBody.innerHTML = "";
      syncEntireControls();
      setSubsetControlsEnabled(true);
      renderTables();
      renderPreview(lastPreviewSummaries);
      loadBrowse({ clearSelection: true });
    }

    function setSubsetControlsEnabled(enabled) {
      els.subsetEntireTable.disabled = !enabled;
      els.subsetWhere.disabled = !enabled || els.subsetEntireTable.checked;
      els.subsetLimit.disabled = !enabled || els.subsetEntireTable.checked;
      els.subsetBrowseApply.disabled = !enabled;
      els.subsetAddDriver.disabled = !enabled;
      if (els.subsetSeedLimitWrap) {
        els.subsetSeedLimitWrap.style.opacity = !enabled || els.subsetEntireTable.checked ? "0.5" : "1";
      }
    }

    function inspectImpact(tableName) {
      if (!tableName || !drivers.length) return;
      gridMode = "impact";
      impactTable = tableName;
      activeTable = tableName;
      selectedKeys.clear();
      browsePage = 0;
      els.subsetTableTitle.textContent = tableName + " · planned rows";
      els.subsetWorkbench.hidden = false;
      setSubsetControlsEnabled(false);
      renderTables();
      renderPreview(lastPreviewSummaries);
      loadImpactRows();
    }

    function updatePager() {
      const size = browsePageSize || 50;
      const totalPages = Math.max(1, Math.ceil(browseTotal / size) || 1);
      const pageDisplay = browseTotal === 0 ? 0 : browsePage + 1;
      els.subsetPager.hidden = false;
      els.subsetPageLabel.textContent =
        browseTotal === 0
          ? "0 rows"
          : "Page " + pageDisplay + " of " + totalPages + " · " + browseTotal + " rows";
      els.subsetPrevPage.disabled = browsePage <= 0 || browseTotal === 0;
      els.subsetNextPage.disabled = browseTotal === 0 || (browsePage + 1) * size >= browseTotal;
    }

    function renderDrivers() {
      els.subsetDriversList.innerHTML = "";
      if (!drivers.length) {
        const empty = document.createElement("div");
        empty.className = "row";
        empty.textContent = "No drivers yet";
        els.subsetDriversList.appendChild(empty);
        return;
      }
      sortDriversInPlace();
      drivers.forEach((d) => {
        const row = document.createElement("div");
        row.className = "row driver-item";
        const title = document.createElement("strong");
        title.textContent = d.table;
        const detail = document.createElement("span");
        detail.style.fontSize = "0.8rem";
        detail.style.color = "var(--muted)";
        if (d.entireTable) {
          detail.textContent = "Entire table";
        } else {
          let t = d.where || "";
          if (d.limit != null) t += (t ? " · " : "") + "seed limit " + d.limit;
          detail.textContent = t || "(empty)";
        }
        const actions = document.createElement("div");
        actions.className = "driver-actions";
        const focusBtn = document.createElement("button");
        focusBtn.type = "button";
        focusBtn.className = "btn secondary";
        focusBtn.textContent = "Edit";
        focusBtn.addEventListener("click", () => selectTable(d.table));
        const rm = document.createElement("button");
        rm.type = "button";
        rm.className = "btn secondary";
        rm.textContent = "Remove";
        rm.addEventListener("click", () => {
          const idx = driverIndexFor(d.table);
          if (idx >= 0) drivers.splice(idx, 1);
          if (gridMode === "impact" && impactTable === d.table) {
            gridMode = "browse";
            impactTable = null;
            setSubsetControlsEnabled(true);
          }
          renderDrivers();
          renderTables();
          schedulePreview();
        });
        actions.appendChild(focusBtn);
        actions.appendChild(rm);
        row.appendChild(title);
        row.appendChild(detail);
        row.appendChild(actions);
        els.subsetDriversList.appendChild(row);
      });
    }

    function renderPreview(tableSummaries) {
      lastPreviewSummaries = Array.isArray(tableSummaries) ? tableSummaries : [];
      els.subsetPreviewList.innerHTML = "";
      if (!lastPreviewSummaries.length) {
        setStatus(els.subsetPreviewStatus, drivers.length ? "No tables in plan" : "No drivers yet");
        return;
      }
      setStatus(
        els.subsetPreviewStatus,
        lastPreviewSummaries.length + " table(s) in plan · click a table to inspect rows"
      );
      const sorted = lastPreviewSummaries.slice().sort((a, b) => cmpTableName(a.table, b.table));
      sorted.forEach((s) => {
        const row = document.createElement("div");
        row.className =
          "row preview-item" + (gridMode === "impact" && impactTable === s.table ? " active" : "");
        row.tabIndex = 0;
        row.title = "Inspect planned rows for " + s.table;
        const title = document.createElement("strong");
        title.textContent = s.table;
        const detail = document.createElement("span");
        detail.style.fontSize = "0.8rem";
        detail.style.color = "var(--muted)";
        const parts = [s.count + " rows"];
        if (s.driverCount) parts.push(s.driverCount + " from driver");
        if (s.requiredByFkCount) {
          const via = Array.isArray(s.requiredBy) ? s.requiredBy.join(", ") : "";
          parts.push(s.requiredByFkCount + " via FK" + (via ? " (" + via + ")" : ""));
        }
        detail.textContent = parts.join(" · ");
        row.appendChild(title);
        row.appendChild(detail);
        row.addEventListener("click", () => inspectImpact(s.table));
        row.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            inspectImpact(s.table);
          }
        });
        els.subsetPreviewList.appendChild(row);
      });
    }

    function schedulePreview() {
      if (previewTimer) clearTimeout(previewTimer);
      previewTimer = setTimeout(runPreview, 350);
    }

    async function runPreview() {
      if (!drivers.length) {
        renderPreview([]);
        if (gridMode === "impact") {
          gridMode = "browse";
          impactTable = null;
          setSubsetControlsEnabled(true);
          if (activeTable) {
            els.subsetTableTitle.textContent = activeTable;
            loadBrowse({ clearSelection: true });
          }
        }
        return;
      }
      setStatus(els.subsetPreviewStatus, "Updating preview…");
      try {
        const res = await fetch("/control/builder/api/preview-subset", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId: cfg.sessionId,
            token: cfg.token,
            drivers: drivers,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.messageId || data.message || "Preview failed (" + res.status + ")");
        }
        const summaries = Array.isArray(data.tables) ? data.tables : [];
        renderPreview(summaries);
        if (gridMode === "impact" && impactTable) {
          const stillThere = summaries.some((s) => s.table === impactTable);
          if (stillThere) {
            loadImpactRows();
          } else {
            gridMode = "browse";
            impactTable = null;
            setSubsetControlsEnabled(true);
            if (activeTable) {
              els.subsetTableTitle.textContent = activeTable;
              loadBrowse({ clearSelection: true });
            }
          }
        }
      } catch (e) {
        setStatus(els.subsetPreviewStatus, e.message || String(e), true);
      }
    }

    function renderGrid(columns, rows, opts) {
      const impact = !!(opts && opts.impact);
      els.subsetGridHead.innerHTML = "";
      els.subsetGridBody.innerHTML = "";
      const headRow = document.createElement("tr");
      if (!impact) {
        const th0 = document.createElement("th");
        th0.textContent = "";
        headRow.appendChild(th0);
      } else {
        const thSrc = document.createElement("th");
        thSrc.textContent = "Source";
        headRow.appendChild(thSrc);
      }
      (columns || []).forEach((c) => {
        const th = document.createElement("th");
        th.textContent = c;
        headRow.appendChild(th);
      });
      els.subsetGridHead.appendChild(headRow);
      const entire = els.subsetEntireTable.checked;
      (rows || []).forEach((r) => {
        const tr = document.createElement("tr");
        if (impact) {
          const tdSrc = document.createElement("td");
          tdSrc.className = "subset-source-cell";
          tdSrc.textContent = r.source || "";
          tr.appendChild(tdSrc);
        } else {
          const td0 = document.createElement("td");
          const cb = document.createElement("input");
          cb.type = "checkbox";
          cb.disabled = entire;
          cb.checked = selectedKeys.has(r.pkKey);
          cb.addEventListener("change", () => {
            if (cb.checked) selectedKeys.add(r.pkKey);
            else selectedKeys.delete(r.pkKey);
          });
          td0.appendChild(cb);
          tr.appendChild(td0);
        }
        (r.values || []).forEach((v) => {
          const td = document.createElement("td");
          td.textContent = v == null ? "" : String(v);
          tr.appendChild(td);
        });
        els.subsetGridBody.appendChild(tr);
      });
    }

    async function loadBrowse(opts) {
      if (!activeTable) return;
      gridMode = "browse";
      impactTable = null;
      const clearSelection = !!(opts && opts.clearSelection);
      if (clearSelection) selectedKeys.clear();
      browsePageSize = Number(els.subsetPageSize.value) || 50;
      setStatus(els.subsetBrowseStatus, "Loading rows…");
      try {
        const entire = els.subsetEntireTable.checked;
        const res = await fetch("/control/builder/api/browse-rows", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId: cfg.sessionId,
            token: cfg.token,
            table: activeTable,
            entireTable: entire,
            where: entire ? null : els.subsetWhere.value || null,
            pageSize: browsePageSize,
            page: browsePage,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.messageId || data.message || "Browse failed (" + res.status + ")");
        }
        browseTotal = typeof data.totalCount === "number" ? data.totalCount : 0;
        browsePage = typeof data.page === "number" ? data.page : browsePage;
        browsePageSize = typeof data.pageSize === "number" ? data.pageSize : browsePageSize;
        renderGrid(data.columns || [], data.rows || [], { impact: false });
        syncEntireControls();
        setSubsetControlsEnabled(true);
        updatePager();
        renderPreview(lastPreviewSummaries);
        const selNote = selectedKeys.size ? " · " + selectedKeys.size + " selected" : "";
        setStatus(
          els.subsetBrowseStatus,
          (data.rows || []).length +
            " row(s) on this page" +
            (entire ? " (entire table — selection disabled)" : selNote)
        );
      } catch (e) {
        setStatus(els.subsetBrowseStatus, e.message || String(e), true);
        els.subsetPager.hidden = true;
      }
    }

    async function loadImpactRows() {
      if (!impactTable || !drivers.length) return;
      browsePageSize = Number(els.subsetPageSize.value) || 50;
      setStatus(els.subsetBrowseStatus, "Loading planned rows…");
      try {
        const res = await fetch("/control/builder/api/preview-subset-rows", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId: cfg.sessionId,
            token: cfg.token,
            drivers: drivers,
            table: impactTable,
            pageSize: browsePageSize,
            page: browsePage,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.messageId || data.message || "Impact rows failed (" + res.status + ")");
        }
        browseTotal = typeof data.totalCount === "number" ? data.totalCount : 0;
        browsePage = typeof data.page === "number" ? data.page : browsePage;
        browsePageSize = typeof data.pageSize === "number" ? data.pageSize : browsePageSize;
        if (data.table) {
          impactTable = data.table;
          els.subsetTableTitle.textContent = data.table + " · planned rows";
        }
        renderGrid(data.columns || [], data.rows || [], { impact: true });
        updatePager();
        setStatus(
          els.subsetBrowseStatus,
          "Inspecting plan · " +
            (data.rows || []).length +
            " row(s) on this page · Source shows why each row was included"
        );
      } catch (e) {
        setStatus(els.subsetBrowseStatus, e.message || String(e), true);
        els.subsetPager.hidden = true;
      }
    }

    function applyFilter() {
      browsePage = 0;
      loadBrowse({ clearSelection: true });
    }

    function reloadCurrentGrid(clearSelection) {
      if (gridMode === "impact") {
        loadImpactRows();
      } else {
        loadBrowse({ clearSelection: !!clearSelection });
      }
    }

    async function addToSubset() {
      if (!activeTable) return;
      const entire = els.subsetEntireTable.checked;
      let driver;
      if (entire) {
        driver = { table: activeTable, entireTable: true, where: "", limit: null };
      } else if (selectedKeys.size > 0) {
        try {
          const res = await fetch("/control/builder/api/pk-predicate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              sessionId: cfg.sessionId,
              token: cfg.token,
              table: activeTable,
              keys: Array.from(selectedKeys),
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            throw new Error(data.messageId || data.message || "Could not build PK predicate");
          }
          driver = {
            table: activeTable,
            entireTable: false,
            where: data.where,
            limit: null,
          };
        } catch (e) {
          setStatus(els.subsetBrowseStatus, e.message || String(e), true);
          return;
        }
      } else {
        const where = (els.subsetWhere.value || "").trim();
        if (!where) {
          setStatus(
            els.subsetBrowseStatus,
            "Set entire table, select rows, or enter a filter before adding.",
            true
          );
          return;
        }
        const limitVal = els.subsetLimit.value;
        driver = {
          table: activeTable,
          entireTable: false,
          where: where,
          limit: limitVal === "" ? null : Number(limitVal),
        };
      }
      const idx = driverIndexFor(activeTable);
      if (idx >= 0) drivers[idx] = driver;
      else drivers.push(driver);
      setStatus(els.subsetBrowseStatus, "Driver added for " + activeTable);
      renderDrivers();
      renderTables();
      schedulePreview();
    }

    function addAllTablesAsDrivers() {
      if (!tables.length) return;
      const byTable = new Map(drivers.map((d) => [d.table, d]));
      tables.forEach((name) => {
        byTable.set(name, {
          table: name,
          entireTable: true,
          where: "",
          limit: null,
        });
      });
      drivers = Array.from(byTable.values());
      sortDriversInPlace();
      setStatus(els.subsetStatus, tables.length + " table(s) · all added as entire-table drivers");
      renderDrivers();
      renderTables();
      schedulePreview();
    }

    els.subsetTableFilter.addEventListener("input", renderTables);
    els.subsetEntireTable.addEventListener("change", () => {
      if (gridMode === "impact") return;
      syncEntireControls();
      browsePage = 0;
      loadBrowse({ clearSelection: true });
    });
    els.subsetBrowseApply.addEventListener("click", applyFilter);
    els.subsetAddDriver.addEventListener("click", addToSubset);
    els.subsetAddAll.addEventListener("click", addAllTablesAsDrivers);
    els.subsetPrevPage.addEventListener("click", () => {
      if (browsePage > 0) {
        browsePage -= 1;
        reloadCurrentGrid(false);
      }
    });
    els.subsetNextPage.addEventListener("click", () => {
      const size = browsePageSize || 50;
      if ((browsePage + 1) * size < browseTotal) {
        browsePage += 1;
        reloadCurrentGrid(false);
      }
    });
    els.subsetPageSize.addEventListener("change", () => {
      browsePage = 0;
      reloadCurrentGrid(false);
    });
    els.apply.addEventListener("click", () => {
      if (!drivers.length) {
        setStatus(els.subsetStatus, "Add at least one driver before applying.", true);
        return;
      }
      postApply({
        enabled: true,
        drivers: drivers.map((d) => ({
          table: d.table,
          where: d.entireTable ? "" : d.where || "",
          limit: d.entireTable ? null : d.limit,
          entireTable: !!d.entireTable,
        })),
      });
    });

    renderDrivers();
    schedulePreview();

    (async function loadTables() {
      try {
        const res = await fetch("/control/builder/api/tables?" + authQuery());
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.messageId || "Failed to load tables (" + res.status + ")");
        }
        const data = await res.json();
        tables = Array.isArray(data.tables) ? data.tables : [];
        sourceType = data.sourceType ? String(data.sourceType) : "";
        setSchemas(data.schemas);
        applyFilterPlaceholder();
        if (sourceType.toUpperCase() === "MONGODB") {
          els.allHint.textContent =
            "Select a collection to browse. Use a MongoDB JSON filter, selected _id rows, or entire collection. Seed limit applies only to filter drivers.";
        }
        setStatus(
          els.subsetStatus,
          tables.length + " table(s)" + (sourceType ? " · " + sourceType : "")
        );
        if (els.subsetAddAll) {
          els.subsetAddAll.disabled = !tables.length;
        }
        renderTables();
      } catch (e) {
        setStatus(els.subsetStatus, e.message || String(e), true);
        if (els.subsetAddAll) {
          els.subsetAddAll.disabled = true;
        }
      }
    })();
  }
})();
