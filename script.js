// Smart Sanitation & Waste Reporting System - JavaScript
// This file handles all the interactive functionality for the system

// Import Leaflet library
const L = window.L

// Global variables
let map
let locationMap
let reports = []
let notifications = []
let currentUser = null

// Initialize the application when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  initializeApp()
})

// Main initialization function
function initializeApp() {
  loadDataFromStorage()
  initializePage()
  setupEventListeners()
}

// Load data from localStorage or create sample data
function loadDataFromStorage() {
  // Load reports from localStorage or create sample data
  const storedReports = localStorage.getItem("sanitationReports")
  if (storedReports) {
    reports = JSON.parse(storedReports)
  } else {
    createSampleData()
  }

  // Load notifications
  const storedNotifications = localStorage.getItem("sanitationNotifications")
  if (storedNotifications) {
    notifications = JSON.parse(storedNotifications)
  }

  // Load admin credentials (for demo purposes)
  if (!localStorage.getItem("adminCredentials")) {
    localStorage.setItem(
      "adminCredentials",
      JSON.stringify({
        username: "admin",
        password: "admin123",
      }),
    )
  }
}

// Create sample data for demonstration
function createSampleData() {
  const sampleReports = [
    {
      id: "RPT001",
      title: "Overflowing Garbage Bin",
      description: "The garbage bin near the park entrance is overflowing and attracting flies.",
      category: "Garbage",
      status: "Submitted",
      lat: 40.7128,
      lng: -74.006,
      image: "/overflowing-garbage-bin.png",
      timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      userId: "user1",
    },
    {
      id: "RPT002",
      title: "Broken Public Toilet",
      description: "The public toilet in Central Plaza has a broken door and needs immediate attention.",
      category: "Toilet",
      status: "In Progress",
      lat: 40.7589,
      lng: -73.9851,
      image: "/broken-public-toilet-door.jpg",
      timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
      userId: "user2",
    },
    {
      id: "RPT003",
      title: "Illegal Dumping Site",
      description: "Someone has been dumping construction waste behind the community center.",
      category: "Other",
      status: "Resolved",
      lat: 40.7505,
      lng: -73.9934,
      image: "/illegal-dumping-construction-waste.jpg",
      timestamp: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      userId: "user3",
    },
  ]

  reports = sampleReports
  saveReportsToStorage()
}

// Initialize page-specific functionality
function initializePage() {
  const currentPage = getCurrentPage()

  switch (currentPage) {
    case "index":
      initializeHomePage()
      break
    case "report":
      initializeReportPage()
      break
    case "admin":
      initializeAdminPage()
      break
  }
}

// Get current page name
function getCurrentPage() {
  const path = window.location.pathname
  if (path.includes("report.html")) return "report"
  if (path.includes("admin.html")) return "admin"
  return "index"
}

// Initialize home page functionality
function initializeHomePage() {
  updateStats()
  populateReportsTable()
  initializeMap()
  updateNotificationCount()
}

// Initialize report page functionality
function initializeReportPage() {
  initializeLocationMap()
  setupImageUpload()
  setupLocationPicker()
}

// Initialize admin page functionality
function initializeAdminPage() {
  checkAdminLogin()
}

// Setup event listeners
function setupEventListeners() {
  // Notifications modal
  const notificationsLink = document.getElementById("notifications-link")
  const notificationsModal = document.getElementById("notifications-modal")
  const closeNotifications = document.getElementById("close-notifications")

  if (notificationsLink) {
    notificationsLink.addEventListener("click", (e) => {
      e.preventDefault()
      showNotifications()
    })
  }

  if (closeNotifications) {
    closeNotifications.addEventListener("click", () => {
      notificationsModal.style.display = "none"
    })
  }

  // Report form submission
  const reportForm = document.getElementById("report-form")
  if (reportForm) {
    reportForm.addEventListener("submit", handleReportSubmission)
  }

  // Admin login
  const loginForm = document.getElementById("login-form")
  if (loginForm) {
    loginForm.addEventListener("submit", handleAdminLogin)
  }

  // Admin logout
  const logoutBtn = document.getElementById("logout-btn")
  if (logoutBtn) {
    logoutBtn.addEventListener("click", handleAdminLogout)
  }

  // Get location button
  const getLocationBtn = document.getElementById("get-location")
  if (getLocationBtn) {
    getLocationBtn.addEventListener("click", getCurrentLocation)
  }

  // Admin filters
  const statusFilter = document.getElementById("status-filter")
  const categoryFilter = document.getElementById("category-filter")

  if (statusFilter) {
    statusFilter.addEventListener("change", filterAdminReports)
  }

  if (categoryFilter) {
    categoryFilter.addEventListener("change", filterAdminReports)
  }
}

// Update statistics on homepage
function updateStats() {
  const totalReports = reports.length
  const pendingReports = reports.filter((r) => r.status === "Submitted").length
  const progressReports = reports.filter((r) => r.status === "In Progress").length
  const resolvedReports = reports.filter((r) => r.status === "Resolved").length

  document.getElementById("total-reports").textContent = totalReports
  document.getElementById("pending-reports").textContent = pendingReports
  document.getElementById("progress-reports").textContent = progressReports
  document.getElementById("resolved-reports").textContent = resolvedReports

  // Update admin stats if on admin page
  if (document.getElementById("admin-total-reports")) {
    document.getElementById("admin-total-reports").textContent = totalReports
    document.getElementById("admin-pending-reports").textContent = pendingReports
    document.getElementById("admin-progress-reports").textContent = progressReports
    document.getElementById("admin-resolved-reports").textContent = resolvedReports
  }
}

// Populate reports table on homepage
function populateReportsTable() {
  const tbody = document.getElementById("reports-tbody")
  if (!tbody) return

  tbody.innerHTML = ""

  // Show latest 10 reports
  const recentReports = reports.slice(-10).reverse()

  recentReports.forEach((report) => {
    const row = document.createElement("tr")
    row.innerHTML = `
            <td>${report.id}</td>
            <td>${report.title}</td>
            <td><span class="category-badge ${report.category.toLowerCase()}">${report.category}</span></td>
            <td><span class="status-badge ${report.status.toLowerCase().replace(" ", "-")}">${report.status}</span></td>
            <td>${formatDate(report.timestamp)}</td>
            <td><button class="btn-view" onclick="viewReportDetails('${report.id}')">View</button></td>
        `
    tbody.appendChild(row)
  })
}

// Initialize main map on homepage
function initializeMap() {
  const mapElement = document.getElementById("map")
  if (!mapElement) return

  // Initialize map centered on New York City
  map = L.map("map").setView([40.7128, -74.006], 12)

  // Add tile layer
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "© OpenStreetMap contributors",
  }).addTo(map)

  // Add markers for each report
  reports.forEach((report) => {
    const marker = createReportMarker(report)
    marker.addTo(map)
  })
}

// Create colored marker based on report status
function createReportMarker(report) {
  const colors = {
    Submitted: "#ef4444", // Red
    "In Progress": "#f97316", // Orange
    Resolved: "#22c55e", // Green
  }

  const color = colors[report.status] || "#6b7280"

  const marker = L.circleMarker([report.lat, report.lng], {
    radius: 8,
    fillColor: color,
    color: "#ffffff",
    weight: 2,
    opacity: 1,
    fillOpacity: 0.8,
  })

  // Add popup with report information
  const popupContent = `
        <div class="map-popup">
            <h4>${report.title}</h4>
            <p><strong>Category:</strong> ${report.category}</p>
            <p><strong>Status:</strong> <span class="status-badge ${report.status.toLowerCase().replace(" ", "-")}">${report.status}</span></p>
            <p><strong>Date:</strong> ${formatDate(report.timestamp)}</p>
            ${report.image ? `<img src="${report.image}" alt="Report image" style="width: 100%; max-width: 200px; margin-top: 10px;">` : ""}
            <button onclick="viewReportDetails('${report.id}')" class="btn-view" style="margin-top: 10px;">View Details</button>
        </div>
    `

  marker.bindPopup(popupContent)
  return marker
}

// Initialize location picker map on report page
function initializeLocationMap() {
  const mapElement = document.getElementById("location-map")
  if (!mapElement) return

  locationMap = L.map("location-map").setView([40.7128, -74.006], 13)

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "© OpenStreetMap contributors",
  }).addTo(locationMap)

  let marker

  // Add click event to map
  locationMap.on("click", (e) => {
    const lat = e.latlng.lat
    const lng = e.latlng.lng

    // Remove existing marker
    if (marker) {
      locationMap.removeLayer(marker)
    }

    // Add new marker
    marker = L.marker([lat, lng], {
      icon: L.icon({
        iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png",
        shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png",
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41],
      }),
    }).addTo(locationMap)

    // Update form fields
    document.getElementById("latitude").value = lat.toFixed(6)
    document.getElementById("longitude").value = lng.toFixed(6)
  })
}

// Setup image upload functionality
function setupImageUpload() {
  const imageInput = document.getElementById("image")
  const uploadPlaceholder = document.getElementById("upload-placeholder")
  const imagePreview = document.getElementById("image-preview")
  const previewImg = document.getElementById("preview-img")
  const removeImageBtn = document.getElementById("remove-image")

  if (!imageInput) return

  imageInput.addEventListener("change", (e) => {
    const file = e.target.files[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (e) => {
        previewImg.src = e.target.result
        uploadPlaceholder.style.display = "none"
        imagePreview.style.display = "block"
      }
      reader.readAsDataURL(file)
    }
  })

  if (removeImageBtn) {
    removeImageBtn.addEventListener("click", () => {
      imageInput.value = ""
      uploadPlaceholder.style.display = "block"
      imagePreview.style.display = "none"
      previewImg.src = "/placeholder.svg"
    })
  }

  // Drag and drop functionality
  if (uploadPlaceholder) {
    uploadPlaceholder.addEventListener("dragover", (e) => {
      e.preventDefault()
      uploadPlaceholder.classList.add("dragover")
    })

    uploadPlaceholder.addEventListener("dragleave", (e) => {
      e.preventDefault()
      uploadPlaceholder.classList.remove("dragover")
    })

    uploadPlaceholder.addEventListener("drop", (e) => {
      e.preventDefault()
      uploadPlaceholder.classList.remove("dragover")

      const files = e.dataTransfer.files
      if (files.length > 0) {
        imageInput.files = files
        imageInput.dispatchEvent(new Event("change"))
      }
    })

    uploadPlaceholder.addEventListener("click", () => {
      imageInput.click()
    })
  }
}

// Setup location picker functionality
function setupLocationPicker() {
  // This function is called when location map is initialized
  // Additional location-related setup can be added here
}

// Get current location using geolocation API
function getCurrentLocation() {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude
        const lng = position.coords.longitude

        document.getElementById("latitude").value = lat.toFixed(6)
        document.getElementById("longitude").value = lng.toFixed(6)

        // Update map view and add marker
        if (locationMap) {
          locationMap.setView([lat, lng], 15)

          // Remove existing markers
          locationMap.eachLayer((layer) => {
            if (layer instanceof L.Marker) {
              locationMap.removeLayer(layer)
            }
          })

          // Add new marker
          L.marker([lat, lng], {
            icon: L.icon({
              iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png",
              shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png",
              iconSize: [25, 41],
              iconAnchor: [12, 41],
              popupAnchor: [1, -34],
              shadowSize: [41, 41],
            }),
          }).addTo(locationMap)
        }
      },
      (error) => {
        alert("Error getting location: " + error.message)
      },
    )
  } else {
    alert("Geolocation is not supported by this browser.")
  }
}

// Handle report form submission
function handleReportSubmission(e) {
  e.preventDefault()

  const formData = new FormData(e.target)
  const imageFile = formData.get("image")

  // Create new report object
  const newReport = {
    id: generateReportId(),
    title: formData.get("title"),
    description: formData.get("description"),
    category: formData.get("category"),
    status: "Submitted",
    lat: Number.parseFloat(formData.get("latitude")),
    lng: Number.parseFloat(formData.get("longitude")),
    image: imageFile && imageFile.size > 0 ? URL.createObjectURL(imageFile) : null,
    timestamp: new Date().toISOString(),
    userId: "user" + Date.now(), // Simple user ID for demo
  }

  // Validate required fields
  if (!newReport.title || !newReport.description || !newReport.category || !newReport.lat || !newReport.lng) {
    alert("Please fill in all required fields and select a location on the map.")
    return
  }

  // Add to reports array and save
  reports.push(newReport)
  saveReportsToStorage()

  // Show success modal
  showSuccessModal(newReport.id)
}

// Generate unique report ID
function generateReportId() {
  const prefix = "RPT"
  const number = (reports.length + 1).toString().padStart(3, "0")
  return prefix + number
}

// Show success modal after report submission
function showSuccessModal(reportId) {
  const modal = document.getElementById("success-modal")
  const reportIdSpan = document.getElementById("report-id")

  if (modal && reportIdSpan) {
    reportIdSpan.textContent = reportId
    modal.style.display = "block"
  }
}

// Handle admin login
function handleAdminLogin(e) {
  e.preventDefault()

  const formData = new FormData(e.target)
  const username = formData.get("username")
  const password = formData.get("password")

  const adminCredentials = JSON.parse(localStorage.getItem("adminCredentials"))

  if (username === adminCredentials.username && password === adminCredentials.password) {
    currentUser = { username, role: "admin" }
    showAdminDashboard()
  } else {
    showLoginError()
  }
}

// Show login error
function showLoginError() {
  const errorDiv = document.getElementById("login-error")
  if (errorDiv) {
    errorDiv.style.display = "block"
    setTimeout(() => {
      errorDiv.style.display = "none"
    }, 3000)
  }
}

// Show admin dashboard after successful login
function showAdminDashboard() {
  document.getElementById("login-screen").style.display = "none"
  document.getElementById("admin-dashboard").style.display = "block"

  updateStats()
  populateAdminReports()
}

// Handle admin logout
function handleAdminLogout() {
  currentUser = null
  document.getElementById("admin-dashboard").style.display = "none"
  document.getElementById("login-screen").style.display = "block"

  // Clear login form
  document.getElementById("login-form").reset()
}

// Check if admin is already logged in
function checkAdminLogin() {
  // For demo purposes, we'll require login each time
  document.getElementById("login-screen").style.display = "block"
  document.getElementById("admin-dashboard").style.display = "none"
}

// Populate admin reports
function populateAdminReports() {
  const container = document.getElementById("admin-reports")
  if (!container) return

  container.innerHTML = ""

  reports.forEach((report) => {
    const reportCard = createAdminReportCard(report)
    container.appendChild(reportCard)
  })
}

// Create admin report card
function createAdminReportCard(report) {
  const card = document.createElement("div")
  card.className = "admin-report-card"
  card.innerHTML = `
        <div class="report-header">
            <div class="report-id">${report.id}</div>
            <div class="report-status">
                <span class="status-badge ${report.status.toLowerCase().replace(" ", "-")}">${report.status}</span>
            </div>
        </div>
        <div class="report-content">
            <h4>${report.title}</h4>
            <p class="report-description">${report.description}</p>
            <div class="report-meta">
                <span class="category-badge ${report.category.toLowerCase()}">${report.category}</span>
                <span class="report-date">${formatDate(report.timestamp)}</span>
            </div>
        </div>
        <div class="report-actions">
            <button class="btn-view" onclick="viewReportDetails('${report.id}')">
                <i class="fas fa-eye"></i> View Details
            </button>
            <div class="status-actions">
                ${report.status === "Submitted" ? `<button class="btn-progress" onclick="updateReportStatus('${report.id}', 'In Progress')">Mark In Progress</button>` : ""}
                ${report.status === "In Progress" ? `<button class="btn-resolve" onclick="updateReportStatus('${report.id}', 'Resolved')">Mark Resolved</button>` : ""}
            </div>
        </div>
    `
  return card
}

// Filter admin reports
function filterAdminReports() {
  const statusFilter = document.getElementById("status-filter").value
  const categoryFilter = document.getElementById("category-filter").value

  let filteredReports = reports

  if (statusFilter) {
    filteredReports = filteredReports.filter((r) => r.status === statusFilter)
  }

  if (categoryFilter) {
    filteredReports = filteredReports.filter((r) => r.category === categoryFilter)
  }

  const container = document.getElementById("admin-reports")
  container.innerHTML = ""

  filteredReports.forEach((report) => {
    const reportCard = createAdminReportCard(report)
    container.appendChild(reportCard)
  })
}

// Update report status
function updateReportStatus(reportId, newStatus) {
  const reportIndex = reports.findIndex((r) => r.id === reportId)
  if (reportIndex !== -1) {
    const oldStatus = reports[reportIndex].status
    reports[reportIndex].status = newStatus

    // If resolved, add notification
    if (newStatus === "Resolved") {
      addNotification({
        id: "NOT" + Date.now(),
        reportId: reportId,
        title: "Report Resolved",
        message: `Your report "${reports[reportIndex].title}" has been resolved.`,
        timestamp: new Date().toISOString(),
        read: false,
      })
    }

    saveReportsToStorage()
    updateStats()
    populateAdminReports()

    // Update map if on homepage
    if (map) {
      map.eachLayer((layer) => {
        if (layer instanceof L.CircleMarker) {
          map.removeLayer(layer)
        }
      })

      reports.forEach((report) => {
        const marker = createReportMarker(report)
        marker.addTo(map)
      })
    }
  }
}

// View report details
function viewReportDetails(reportId) {
  const report = reports.find((r) => r.id === reportId)
  if (!report) return

  const modal = document.getElementById("report-modal")
  const modalBody = document.getElementById("modal-body")

  if (!modal || !modalBody) return

  modalBody.innerHTML = `
        <div class="report-details">
            <div class="detail-header">
                <h4>${report.title}</h4>
                <span class="status-badge ${report.status.toLowerCase().replace(" ", "-")}">${report.status}</span>
            </div>
            
            <div class="detail-grid">
                <div class="detail-section">
                    <h5><i class="fas fa-info-circle"></i> Information</h5>
                    <p><strong>Report ID:</strong> ${report.id}</p>
                    <p><strong>Category:</strong> <span class="category-badge ${report.category.toLowerCase()}">${report.category}</span></p>
                    <p><strong>Date Submitted:</strong> ${formatDate(report.timestamp)}</p>
                    <p><strong>Description:</strong></p>
                    <p class="description">${report.description}</p>
                </div>
                
                <div class="detail-section">
                    <h5><i class="fas fa-map-marker-alt"></i> Location</h5>
                    <p><strong>Coordinates:</strong> ${report.lat.toFixed(6)}, ${report.lng.toFixed(6)}</p>
                    <div id="detail-map" class="detail-map"></div>
                </div>
                
                ${
                  report.image
                    ? `
                <div class="detail-section">
                    <h5><i class="fas fa-camera"></i> Photo Evidence</h5>
                    <img src="${report.image}" alt="Report image" class="detail-image">
                </div>
                `
                    : ""
                }
            </div>
        </div>
    `

  modal.style.display = "block"

  // Initialize detail map
  setTimeout(() => {
    const detailMapElement = document.getElementById("detail-map")
    if (detailMapElement) {
      const detailMap = L.map("detail-map").setView([report.lat, report.lng], 15)

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap contributors",
      }).addTo(detailMap)

      L.marker([report.lat, report.lng]).addTo(detailMap)
    }
  }, 100)

  // Close modal functionality
  const closeModal = document.getElementById("close-modal")
  if (closeModal) {
    closeModal.onclick = () => {
      modal.style.display = "none"
    }
  }

  window.onclick = (event) => {
    if (event.target === modal) {
      modal.style.display = "none"
    }
  }
}

// Add notification
function addNotification(notification) {
  notifications.push(notification)
  saveNotificationsToStorage()
  updateNotificationCount()
}

// Show notifications modal
function showNotifications() {
  const modal = document.getElementById("notifications-modal")
  const notificationsList = document.getElementById("notifications-list")

  if (!modal || !notificationsList) return

  if (notifications.length === 0) {
    notificationsList.innerHTML = '<p class="no-notifications">No notifications yet.</p>'
  } else {
    notificationsList.innerHTML = notifications
      .map(
        (notification) => `
            <div class="notification-item ${notification.read ? "read" : "unread"}">
                <div class="notification-header">
                    <h5>${notification.title}</h5>
                    <span class="notification-date">${formatDate(notification.timestamp)}</span>
                </div>
                <p>${notification.message}</p>
                <small>Report ID: ${notification.reportId}</small>
            </div>
        `,
      )
      .join("")

    // Mark all as read
    notifications.forEach((n) => (n.read = true))
    saveNotificationsToStorage()
    updateNotificationCount()
  }

  modal.style.display = "block"
}

// Update notification count
function updateNotificationCount() {
  const countElement = document.getElementById("notification-count")
  if (countElement) {
    const unreadCount = notifications.filter((n) => !n.read).length
    countElement.textContent = unreadCount
    countElement.style.display = unreadCount > 0 ? "inline" : "none"
  }
}

// Save reports to localStorage
function saveReportsToStorage() {
  localStorage.setItem("sanitationReports", JSON.stringify(reports))
}

// Save notifications to localStorage
function saveNotificationsToStorage() {
  localStorage.setItem("sanitationNotifications", JSON.stringify(notifications))
}

// Format date for display
function formatDate(dateString) {
  const date = new Date(dateString)
  return date.toLocaleDateString() + " " + date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
}

// Utility function to handle responsive behavior
function handleResize() {
  if (map) {
    map.invalidateSize()
  }
  if (locationMap) {
    locationMap.invalidateSize()
  }
}

// Add resize listener
window.addEventListener("resize", handleResize)
