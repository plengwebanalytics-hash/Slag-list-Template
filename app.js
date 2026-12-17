(function () {
  "use strict";

  const STORAGE_KEY = "fieldnote.snag-report.v1";
  const projectFields = ["project-name", "facility-type", "visit-type", "report-date", "prepared-by", "client-name"];
  const snagList = document.getElementById("snag-items");
  const commentsList = document.getElementById("comments-list");
  const snagTemplate = document.getElementById("snag-item-template");
  const commentTemplate = document.getElementById("comment-template");
  const statusElement = document.getElementById("save-status");
  let saveTimer;

  const sampleSnags = [
    ["Cabinetry workmanship, lipping defects", "Make good the lipping and edges of the MDF boards."],
    ["Gate valve housing", "Change the gate valve housing from PVC pipe to a masonry inspection chamber with accessible cover."],
    ["Lockable cabinets in the lab and pharmacy", "Add or change the cabinets to lockable ones."],
    ["Wooden door frames workmanship and finish", "Make good the defects. Sand and stain the door frames for a better finish."],
    ["Workmanship to top of the half walls", "Make good the top of the half walls for a better finish."],
    ["Roof top light window", "Include louvers or vents to alternate with the glazing."],
    ["Gable wall to the main entrance", "Change the flood light position to allow for branding of the gable wall."],
    ["Masonry finish to bottom of the roofing sheets", "Make good the masonry wall finish below the roofing sheets."],
    ["Plaster joints along the dhobi sink", "Refine the finishes on the joints of the dhobi sink. Clean out splurged paint."],
    ["Finish along the external walkway", "Allow for a finishing screed for a smoother surface."],
    ["Refine expansion joints along the corridor", "Level the corridor to ensure no blockage of existing weep holes."],
    ["Branding wall finish", "Refine plaster on the surface."],
    ["Steel barge boards and gutters", "Align steel barge boards and gutters. Make good all joints."]
  ];
  const sampleComments = [
    "Allow for an additional coat of paint to all surfaces",
    "Refine the expansion joints along the walls",
    "Channel downpipes into rainwater harvesting tank",
    "Refine plaster joints at the precast concrete louvers",
    "Clean out splurged paint on all surfaces"
  ];

  function setSaveStatus(message, failed) {
    statusElement.classList.toggle("error", Boolean(failed));
    statusElement.innerHTML = '<span class="save-dot"></span> ' + message;
  }

  function syncCoverPreview() {
    const projectName = document.getElementById("project-name").value.trim();
    const facilityType = document.getElementById("facility-type").value.trim();
    const visitType = document.getElementById("visit-type").value.trim();
    const reportDate = document.getElementById("report-date").value;
    document.getElementById("cover-project-name").textContent = projectName || "PROJECT NAME";
    document.getElementById("cover-facility-type").textContent = facilityType;
    document.getElementById("cover-visit-type").textContent = visitType;
    document.getElementById("cover-report-date").textContent = reportDate
      ? new Intl.DateTimeFormat("en", { month: "long", year: "numeric" }).format(new Date(reportDate + "T12:00:00")).toUpperCase()
      : "REPORT DATE";
  }

  function readReport() {
    return {
      project: projectFields.reduce(function (fields, id) {
        fields[id] = document.getElementById(id).value;
        return fields;
      }, {}),
      snags: Array.from(snagList.querySelectorAll(".snag-card")).map(function (card) {
        return {
          description: card.querySelector(".snag-description").value,
          status: card.querySelector(".status-select").value,
          action: card.querySelector(".snag-action").value,
          photos: Array.from(card.querySelectorAll(".photo-thumb img")).map(function (image) {
            return image.src;
          })
        };
      }),
      comments: Array.from(commentsList.querySelectorAll(".comment-input")).map(function (input) {
        return input.value;
      }),
      version: 1
    };
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[character];
    });
  }

  function buildPrintDocument(report) {
    const projectName = report.project["project-name"].trim();
    const facilityType = report.project["facility-type"].trim();
    const visitType = report.project["visit-type"].trim();
    const reportDate = document.getElementById("cover-report-date").textContent;
    const logoEmblem = new URL("assets/pleng-emblem.png", window.location.href).href;
    const plengWordmark = new URL("assets/pleng-limited-wordmark.png", window.location.href).href;
    const mpesaWordmark = new URL("assets/mpesa-foundation.png", window.location.href).href;
    let itemNumber = 0;
    const snagRows = report.snags.map(function (snag) {
      const photos = snag.photos.filter(function (photo) {
        return typeof photo === "string" && photo.indexOf("data:image/") === 0;
      });
      if (!snag.description.trim() && !snag.action.trim() && !photos.length) return "";
      itemNumber++;
      return '<article class="snag-card">' +
        '<div class="item-index">' + String(itemNumber).padStart(2, "0") + '</div>' +
        '<div class="item-description">' + escapeHtml(snag.description) + '</div>' +
        '<div class="item-status">' + escapeHtml(snag.status) + '</div>' +
        '<div class="item-action">' + escapeHtml(snag.action) + '</div>' +
        (photos.length ? '<div class="photo-strip">' + photos.map(function (photo) {
          return '<img src="' + escapeHtml(photo) + '" alt="Snag photo">';
        }).join("") + '</div>' : "") +
        '</article>';
    }).join("");
    const comments = report.comments.filter(function (comment) {
      return comment.trim();
    });
    const logoAlt = "Pleng Limited";
    return '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">' +
      '<title>' + escapeHtml(projectName) + ' — Snag List</title>' +
      '<base href="' + escapeHtml(window.location.href) + '">' +
      '<style>' +
      '@page{size:A4;margin:15mm 14mm}*{box-sizing:border-box}' +
      'html,body{margin:0;padding:0;color:#17241f;font:10pt Arial,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      '.report{width:100%}.cover-preview{height:70mm;display:grid;grid-template-rows:32mm 23mm 15mm;text-align:center}' +
      '.cover-logo-band,.cover-title-band{display:flex;flex-direction:column;align-items:center;justify-content:center;background:#17172f;color:#fff}' +
      '.cover-logo-band{gap:2mm;padding:1mm}.pleng-logo{display:flex;flex-direction:column;align-items:center;gap:1mm}' +
      '.pleng-emblem{display:block;width:9mm;height:auto}.pleng-wordmark,.mpesa-wordmark{display:block;width:39mm;height:auto}' +
      '.cover-project-band{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:1mm 3mm 3mm;background:#fff;color:#17172f}' +
      '.cover-project-band strong{font-size:20pt;line-height:1.05;text-transform:uppercase}.cover-project-band .facility{font-size:14pt;line-height:1.15;text-transform:uppercase}.cover-project-band .visit{font-size:9pt;font-weight:bold}' +
      '.cover-title-band{gap:2mm}.cover-title-band span{font-size:16pt;letter-spacing:.17em}.cover-title-band strong{font-size:9pt}' +
      '.snags-section{margin-top:5mm}.table-head,.snag-card{display:grid;grid-template-columns:10mm minmax(0,1.1fr) 27mm minmax(0,1fr);gap:3mm}' +
      '.table-head{padding:0 3mm 2mm;border-bottom:.4mm solid #777;color:#222;font-size:8pt;font-weight:bold;letter-spacing:1px}' +
      '.snag-card{grid-template-rows:auto auto;min-height:0;padding:3mm;border-bottom:.25mm solid #d5d5d5;break-inside:avoid;align-items:start}' +
      '.item-index{grid-column:1;grid-row:1;width:8mm;height:8mm;display:flex;align-items:center;justify-content:center;background:#f0f0f4;color:#17172f;font-weight:bold}' +
      '.item-description{grid-column:2;grid-row:1;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.35}' +
      '.item-status{grid-column:3;grid-row:1;color:#5b5148;font-size:8.5pt;line-height:1.35}' +
      '.item-action{grid-column:4;grid-row:1;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.35}' +
      '.photo-strip{grid-column:2/-1;grid-row:2;display:flex;flex-wrap:wrap;gap:2mm;margin-top:2mm;padding-top:2mm;border-top:.2mm solid #eee}' +
      '.photo-strip img{display:block;width:65mm;max-width:100%;max-height:45mm;height:auto;object-fit:contain;break-inside:avoid}' +
      '.comments-section{margin-top:8mm;break-inside:avoid}.comments-section h2{margin:0 0 3mm;color:#222;font-size:13pt}.comment{margin:0 0 2mm;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.35}' +
      '</style></head><body><main class="report">' +
      '<header class="cover-preview"><div class="cover-logo-band"><div class="pleng-logo">' +
      '<img class="pleng-emblem" src="' + escapeHtml(logoEmblem) + '" alt="' + logoAlt + '">' +
      '<img class="pleng-wordmark" src="' + escapeHtml(plengWordmark) + '" alt="' + logoAlt + '">' +
      '</div><img class="mpesa-wordmark" src="' + escapeHtml(mpesaWordmark) + '" alt="M-Pesa Foundation"></div>' +
      '<div class="cover-project-band"><strong>' + escapeHtml(projectName) + '</strong>' +
      (facilityType ? '<span class="facility">' + escapeHtml(facilityType) + '</span>' : "") +
      (visitType ? '<span class="visit">' + escapeHtml(visitType) + '</span>' : "") +
      '</div><div class="cover-title-band"><span>SNAG LIST</span><strong>' + escapeHtml(reportDate) + '</strong></div></header>' +
      (itemNumber ? '<section class="snags-section"><div class="table-head"><span>ITEM</span><span>DESCRIPTION</span><span>STATUS</span><span>ACTION</span></div>' + snagRows + '</section>' : "") +
      (comments.length ? '<section class="comments-section"><h2>Additional comments</h2>' + comments.map(function (comment) {
        return '<p class="comment">' + escapeHtml(comment) + '</p>';
      }).join("") + '</section>' : "") +
      '</main></body></html>';
  }

  function printReport() {
    const reportFrame = document.createElement("iframe");
    reportFrame.title = "Snag list print view";
    reportFrame.setAttribute("aria-hidden", "true");
    reportFrame.style.position = "fixed";
    reportFrame.style.inset = "0";
    reportFrame.style.top = "0";
    reportFrame.style.width = "100%";
    reportFrame.style.height = "100%";
    reportFrame.style.border = "0";
    reportFrame.style.zIndex = "9999";
    reportFrame.onload = function () {
      const printWindow = reportFrame.contentWindow;
      if (!printWindow) {
        reportFrame.remove();
        setSaveStatus("Could not open the report print view", true);
        return;
      }
      printWindow.addEventListener("afterprint", function () {
        reportFrame.remove();
      }, { once: true });
      printWindow.focus();
      printWindow.print();
    };
    reportFrame.srcdoc = buildPrintDocument(readReport());
    document.body.appendChild(reportFrame);
  }

  function saveReport() {
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(function () {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(readReport()));
        setSaveStatus("Draft saved", false);
      } catch (error) {
        setSaveStatus("Could not save — export a backup", true);
        console.error("Unable to save the snag-list draft.", error);
      }
    }, 250);
  }

  function updateCounts() {
    const count = snagList.querySelectorAll(".snag-card").length;
    document.getElementById("heading-item-count").textContent = count;
    document.getElementById("nav-item-count").textContent = count;
    document.getElementById("empty-state").hidden = count > 0;
  }

  function updateStatusStyle(select) {
    select.dataset.status = select.value;
    select.parentElement.dataset.status = select.value;
  }

  function addPhoto(strip, dataUrl) {
    const wrapper = document.createElement("span");
    wrapper.className = "photo-thumb";
    const image = document.createElement("img");
    image.src = dataUrl;
    image.alt = "Attached snag evidence";
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "photo-remove";
    remove.setAttribute("aria-label", "Remove photo");
    remove.textContent = "×";
    remove.addEventListener("click", function () {
      wrapper.remove();
      saveReport();
    });
    wrapper.append(image, remove);
    strip.appendChild(wrapper);
  }

  function addSnag(item) {
    const fragment = snagTemplate.content.cloneNode(true);
    const card = fragment.querySelector(".snag-card");
    const index = document.createElement("span");
    index.className = "item-index";
    index.textContent = String(snagList.children.length + 1).padStart(2, "0");
    card.replaceChild(index, card.querySelector(".item-index"));

    const description = card.querySelector(".snag-description");
    const action = card.querySelector(".snag-action");
    const status = card.querySelector(".status-select");
    description.setAttribute("aria-label", "Description for item " + (snagList.children.length + 1));
    action.setAttribute("aria-label", "Action required for item " + (snagList.children.length + 1));
    status.setAttribute("aria-label", "Status for item " + (snagList.children.length + 1));
    if (item) {
      description.value = item.description || "";
      action.value = item.action || "";
      status.value = ["Outstanding", "In progress", "Resolved"].indexOf(item.status) >= 0 ? item.status : "Outstanding";
      (item.photos || []).forEach(function (photo) {
        if (typeof photo === "string" && photo.indexOf("data:image/") === 0) addPhoto(card.querySelector(".photo-strip"), photo);
      });
    }
    updateStatusStyle(status);
    status.addEventListener("change", function () { updateStatusStyle(status); saveReport(); });
    card.querySelector(".remove-item").addEventListener("click", function () {
      card.remove();
      renumberItems();
      updateCounts();
      saveReport();
    });
    card.querySelector(".photo-input").addEventListener("change", function (event) {
      const input = event.currentTarget;
      Array.from(input.files || []).forEach(function (file) {
        if (!file.type.startsWith("image/")) return;
        resizeImage(file).then(function (dataUrl) {
          addPhoto(card.querySelector(".photo-strip"), dataUrl);
          saveReport();
        }).catch(function (error) {
          setSaveStatus("Photo could not be added", true);
          console.error("Unable to process the selected photo.", error);
        });
      });
      input.value = "";
    });
    card.addEventListener("input", saveReport);
    snagList.appendChild(fragment);
    updateCounts();
    saveReport();
    description.focus();
  }

  function resizeImage(file) {
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onerror = function () { reject(reader.error || new Error("Unable to read the selected image.")); };
      reader.onload = function () {
        const image = new Image();
        image.onerror = function () { reject(new Error("The selected file is not a readable image.")); };
        image.onload = function () {
          const maxDimension = 1400;
          const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
          const context = canvas.getContext("2d");
          if (!context) { reject(new Error("Could not prepare the image for this report.")); return; }
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.78));
        };
        image.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });
  }

  function renumberItems() {
    Array.from(snagList.querySelectorAll(".snag-card")).forEach(function (card, index) {
      const itemNumber = index + 1;
      card.querySelector(".item-index").textContent = String(itemNumber).padStart(2, "0");
      card.querySelector(".snag-description").setAttribute("aria-label", "Description for item " + itemNumber);
      card.querySelector(".snag-action").setAttribute("aria-label", "Action required for item " + itemNumber);
      card.querySelector(".status-select").setAttribute("aria-label", "Status for item " + itemNumber);
    });
  }

  function addComment(value) {
    const fragment = commentTemplate.content.cloneNode(true);
    const row = fragment.querySelector(".comment-row");
    const input = row.querySelector(".comment-input");
    input.value = value || "";
    input.setAttribute("aria-label", "Additional comment " + (commentsList.children.length + 1));
    input.addEventListener("input", saveReport);
    row.querySelector(".remove-comment").addEventListener("click", function () {
      row.remove();
      renumberComments();
      saveReport();
    });
    commentsList.appendChild(fragment);
    if (!value) input.focus();
  }

  function renumberComments() {
    Array.from(commentsList.querySelectorAll(".comment-input")).forEach(function (input, index) {
      input.setAttribute("aria-label", "Additional comment " + (index + 1));
    });
  }

  function renderReport(report) {
    projectFields.forEach(function (id) {
      const value = report.project && report.project[id];
      document.getElementById(id).value = typeof value === "string" ? value : "";
    });
    if (!document.getElementById("facility-type").value && /^mutithi health centre$/i.test(document.getElementById("project-name").value.trim())) {
      document.getElementById("project-name").value = "Mutithi";
      document.getElementById("facility-type").value = "Health Centre";
    }
    snagList.replaceChildren();
    commentsList.replaceChildren();
    (Array.isArray(report.snags) ? report.snags : []).forEach(addSnag);
    (Array.isArray(report.comments) ? report.comments : []).forEach(function (comment) {
      addComment(typeof comment === "string" ? comment : "");
    });
    updateCounts();
    syncCoverPreview();
    saveReport();
  }

  function importReportFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onerror = function () {
      setSaveStatus("Could not read the backup", true);
      console.error("Unable to read the selected report backup.", reader.error);
    };
    reader.onload = function () {
      try {
        const data = JSON.parse(String(reader.result));
        if (!data || typeof data !== "object" || !data.project || !Array.isArray(data.snags) || !Array.isArray(data.comments)) {
          throw new Error("This file is not a valid Pleng Limited report backup.");
        }
        renderReport(data);
        setSaveStatus("Backup imported", false);
      } catch (error) {
        setSaveStatus("Invalid report backup", true);
        console.error("Unable to import the selected report backup.", error);
      }
    };
    reader.readAsText(file);
  }

  function downloadBackup() {
    const file = new Blob([JSON.stringify(readReport(), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    const project = document.getElementById("project-name").value.trim().replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase();
    link.href = url;
    link.download = (project || "snag-list") + "-snag-list.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function loadSavedReport() {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        renderReport(JSON.parse(saved));
        return;
      } catch (error) {
        setSaveStatus("Saved draft is invalid — start a new report", true);
        console.error("Unable to restore the saved snag-list draft.", error);
        return;
      }
    }
    document.getElementById("facility-type").value = "Health Centre";
    const today = new Date();
    document.getElementById("report-date").value = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, "0"),
      String(today.getDate()).padStart(2, "0")
    ].join("-");
    syncCoverPreview();
  }

  projectFields.forEach(function (id) {
    document.getElementById(id).addEventListener("input", function () {
      syncCoverPreview();
      saveReport();
    });
    document.getElementById(id).addEventListener("change", function () {
      syncCoverPreview();
      saveReport();
    });
  });
  document.querySelectorAll(".rail-nav .nav-link").forEach(function (link) {
    link.addEventListener("click", function () {
      document.querySelectorAll(".rail-nav .nav-link").forEach(function (navLink) {
        navLink.classList.remove("active");
        navLink.removeAttribute("aria-current");
      });
      link.classList.add("active");
      link.setAttribute("aria-current", "location");
    });
  });
  document.getElementById("add-item-button").addEventListener("click", function () { addSnag(); });
  document.getElementById("empty-add-button").addEventListener("click", function () { addSnag(); });
  document.getElementById("add-comment-button").addEventListener("click", function () { addComment(""); });
  window.addEventListener("beforeprint", function () {
    let printableSnagCount = 0;
    document.querySelectorAll(".snag-card").forEach(function (card) {
      const description = card.querySelector(".snag-description").value;
      const action = card.querySelector(".snag-action").value;
      const hasPhotos = card.querySelector(".photo-thumb") !== null;
      const hasContent = Boolean(description.trim() || action.trim() || hasPhotos);
      card.classList.toggle("is-empty-print", !hasContent);
      if (hasContent) printableSnagCount++;
      card.querySelector(".snag-description-print").textContent = description;
      card.querySelector(".snag-action-print").textContent = action;
    });
    document.querySelector(".snags-section").classList.toggle("has-print-items", printableSnagCount > 0);

    let printableCommentCount = 0;
    document.querySelectorAll(".comment-row").forEach(function (row) {
      const value = row.querySelector(".comment-input").value;
      const hasContent = Boolean(value.trim());
      row.classList.toggle("is-empty-print", !hasContent);
      if (hasContent) printableCommentCount++;
      row.querySelector(".comment-print").textContent = value;
    });
    document.querySelector(".comments-section").classList.toggle("has-print-comments", printableCommentCount > 0);
  });
  window.addEventListener("afterprint", function () {
    document.querySelectorAll(".snag-card .print-text").forEach(function (text) {
      text.textContent = "";
    });
    document.querySelectorAll(".snag-card, .comment-row").forEach(function (row) {
      row.classList.remove("is-empty-print");
    });
    document.querySelectorAll(".comment-row .comment-print").forEach(function (text) {
      text.textContent = "";
    });
    document.querySelector(".snags-section").classList.remove("has-print-items");
    document.querySelector(".comments-section").classList.remove("has-print-comments");
  });
  document.getElementById("print-button").addEventListener("click", function () {
    if (!document.getElementById("project-name").value.trim()) {
      document.getElementById("project-name").focus();
      setSaveStatus("Add a project name before printing", true);
      return;
    }
    printReport();
  });
  document.getElementById("backup-button").addEventListener("click", downloadBackup);
  document.getElementById("import-file").addEventListener("change", function (event) {
    importReportFile(event.currentTarget.files[0]);
    event.currentTarget.value = "";
  });
  document.getElementById("sample-button").addEventListener("click", function () {
    const hasNotes = snagList.children.length || commentsList.children.length;
    if (hasNotes && !window.confirm("Replace the current snag items and comments with the Mutithi sample list?")) return;
    snagList.replaceChildren();
    commentsList.replaceChildren();
    sampleSnags.forEach(function (snag) { addSnag({ description: snag[0], action: snag[1], status: "Outstanding" }); });
    sampleComments.forEach(function (comment) { addComment(comment); });
    if (!document.getElementById("project-name").value) document.getElementById("project-name").value = "Mutithi";
    if (!document.getElementById("facility-type").value) document.getElementById("facility-type").value = "Health Centre";
    if (!document.getElementById("visit-type").value) document.getElementById("visit-type").value = "Pre-Handover Site Visit";
    syncCoverPreview();
    saveReport();
  });

  loadSavedReport();
})();
