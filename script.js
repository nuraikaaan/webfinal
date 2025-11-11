// THEME TOGGLE WITH LOCAL STORAGE
$(document).ready(function()  {
  const theme = localStorage.getItem("theme") || "light";
  if (theme === "dark") $("body").addClass("dark-mode");
  $("#themeToggle").on("click", function() {
    $("body").toggleClass("dark-mode");
    localStorage.setItem("theme", $("body").hasClass("dark-mode") ? "dark" : "light");
  });
});


const flights = [
  { from: "Almaty", to: "Astana", time: "13:10", price: "₸32500" },
  { from: "Almaty", to: "Dubai", time: "16:30", price: "₸55000" },
  { from: "Astana", to: "Istanbul", time: "09:45", price: "₸90000" },
  { from: "Astana", to: "London", time: "22:00", price: "₸205000" },
  { from: "Shymkent", to: "Moscow", time: "18:15", price: "₸78000" },
  { from: "Astana", to: "Bali", time: "20:15", price: "₸120000" }
];

// Currency conversion function (API integration)
function convertToUSD(kztPrice, callback) {
  fetch("https://open.er-api.com/v6/latest/KZT")
    .then(function(response) {
      return response.json();
    })
    .then(function(data) {
      var rate = data.rates.USD;
      var numericPrice = parseFloat(kztPrice.replace(/[₸,]/g, ""));
      var usd = (numericPrice * rate).toFixed(2);
      callback("$" + usd);
    })
    .catch(function(error) {
      console.error("Currency conversion failed:", error);
      callback("Conversion error");
    });
}

$(document).ready(function()  {
  $("#searchBtn").on("click", function() {
    var city = ($("#departureInput").val() || "").trim();
    if (!city) {
      alert("Please enter a departure city");
      return;
    }
    var results = flights.filter(function(f) {
      return f.from.toLowerCase() === city.toLowerCase();
    });
    renderFlights(results, city);
  });
});

// Render flights with KZT + USD
function renderFlights(results, city) {
  var container = $("#flightResults");
  if (!results.length) {
    container.html("<div class='alert alert-warning'>No flights found from " + city + ".</div>");
    return;
  }

  var html = "<h4>Available Flights from " + city + "</h4><ul class='list-group'>";
  var count = 0;

  results.forEach(function(flight) {
    convertToUSD(flight.price, function(usdPrice) {
      html += "<li class='list-group-item'>" +
        "✈️ <strong>" + flight.from + "</strong> → <strong>" + flight.to + "</strong><br>" +
        "🕒 Departure: " + flight.time + " | 💸 Price: " + flight.price + " (" + usdPrice + ")" +
        "<button class='btn btn-sm btn-success float-right book-quick' data-from='" + flight.from + "' data-to='" + flight.to + "' data-date='" + new Date().toISOString().slice(0,10) + "'>Book</button>" +
        "</li>";
      count++;
      if (count === results.length) {
        html += "</ul>";
        $container.html(html);
      }
    });
  });
}

// Quick book button → prefill booking form via localStorage and redirect
$(document).on("click", ".book-quick", function() {
  const bookingDraft = {
    from: $(this).data("from"),
    to: $(this).data("to"),
    date: $(this).data("date")
  };
  localStorage.setItem("bookingDraft", JSON.stringify(bookingDraft));
  window.location.href = "booking.html";
});

// On booking page, prefill from quick book
$(document).ready(function()  {
  if ($("#bookingForm").length) {
    const draft = JSON.parse(localStorage.getItem("bookingDraft") || "{}");
    if (draft.from) $("#from").val(draft.from);
    if (draft.to) $("#to").val(draft.to);
    if (draft.date) $("#date").val(draft.date);
  }
});

// OpenWeatherMap AJAX
async function getWeather(city) {
  const apiKey = "5e07b660cea0dd674dd0fbf049e1c5a9"; 

  try {
    const response = await fetch(`https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${apiKey}&units=metric`);
    const data = await response.json();
    console.log(data);

    if (data && data.main) {
      const temp = data.main.temp;
      const desc = data.weather[0].description;
      const icon = data.weather[0].icon;
      const iconUrl = `https://openweathermap.org/img/wn/${icon}@2x.png`;

      const formattedDesc = desc.charAt(0).toUpperCase() + desc.slice(1);

      // Вывод карточки
      $("#weatherBox").html(`
        <div class="card p-3 shadow-sm">
          <h4>🌤️ Weather in ${city}</h4>
          <img src="${iconUrl}" alt="${formattedDesc}" style="width:60px;" />
          <p><strong>Temperature:</strong> ${temp} °C</p>
          <p><strong>Conditions:</strong> ${formattedDesc}</p>
        </div>
      `);
    } else {
      $("#weatherBox").html(`<div class="alert alert-secondary">Weather data unavailable for "${city}".</div>`);
    }
  } catch (error) {
    console.error("Weather fetch error:", error);
    $("#weatherBox").html(`<div class="alert alert-danger">Failed to fetch weather. Please try again later.</div>`);
  }
}


$("#checkWeatherBtn").on("click", function() {
  const city = $("#departureInput").val().trim();
  if (city) {
    getWeather(city); 
  } else {
    alert("Enter city name correctly to get weather");
  }
});


// Booking form → localStorage
$(document).ready(function()  {
  function validateField(id, testFn, errorMsg) {
    const $input = $("#" + id);
    const value = $input.val().trim();
    const isValid = testFn(value);

    if (!isValid) {
      $input.addClass("is-invalid").removeClass("is-valid");
      $input.next(".invalid-feedback").text(errorMsg).show();
    } else {
      $input.removeClass("is-invalid").addClass("is-valid");
      $input.next(".invalid-feedback").hide();
    }

    return isValid;
  }

  $("#bookingForm").on("submit", function(e) {
    e.preventDefault();

    const validName = validateField("name", v => v.length >= 2, "Name must be at least 2 characters.");
    const validEmail = validateField("email", v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Please enter a valid email.");
    const validCities = validateField("to", v => v !== $("#from").val(), "Destination must be different from departure.");
    const validDate = validateField("date", v => v > new Date().toISOString().slice(0, 10), "Date must be in the future.");

    if (!(validName && validEmail && validCities && validDate)) {
      alert("Please fix the errors before submitting.");
      return;
    }

    // Save booking
    const booking = {
      name: $("#name").val(),
      email: $("#email").val(),
      from: $("#from").val(),
      to: $("#to").val(),
      date: $("#date").val(),
    };
    const all = JSON.parse(localStorage.getItem("bookings") || "[]");
    all.push(booking);
    localStorage.setItem("bookings", JSON.stringify(all));

    window.location.href = "confirmation.html";
  });
});


// Confirmation page rendering
$(document).ready(function()  {
  const $summary = $("#summary");
  const bookings = JSON.parse(localStorage.getItem("bookings") || "[]");
  const last = bookings[bookings.length - 1];
  if (!last) {
    $summary.html(`<div class="alert alert-info">No booking found.</div>`);
    return;
    }
  $summary.html(`
    <p><strong>Passenger Name:</strong> ${last.name}</p>
    <p><strong>From:</strong> ${last.from}</p>
    <p><strong>To:</strong> ${last.to}</p>
    <p><strong>Date:</strong> ${last.date}</p>
  `);
});

// Contact form UX
$(document).ready(function()  {
  $("#contactForm").on("submit", function(e) {
    e.preventDefault();
    alert("Message sent! We will get back to you soon.");
    this.reset();
  });
});

// Auth simulation: register + login
  $("#registerForm").on("submit", function(e) {
    e.preventDefault();

    // Validate fields
    const validName = validateField("name", v => v.length >= 2, "Name must be at least 2 characters.");
    const validEmail = validateField("regEmail", v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Please enter a valid email.");
    const validPassword = validateField("regPassword", v => v.length >= 6, "Password must be at least 6 characters.");

    if (!(validName && validEmail && validPassword)) {
      alert("Please fix the errors before submitting.");
      return;
    }

    // Save user to localStorage (simulated registration)
    const email = $("#regEmail").val();
    const password = $("#regPassword").val();
    localStorage.setItem("user", JSON.stringify({ email, password }));

    alert("Registered successfully!");
    window.location.href = "login.html";
  });


$("#loginForm").on("submit", function(e) {
    e.preventDefault();
    const email = $("#loginEmail").val();
    const password = $("#loginPassword").val();
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    if (user.email === email && user.password === password) {
      localStorage.setItem("loggedIn", "true");
      alert("Login successful!");
      window.location.href = "flights.html";
    }
  });;

// My bookings page
$(document).ready(function()  {
  const list = $("#bookingsList");
  if (!list.length) return;
  const bookings = JSON.parse(localStorage.getItem("bookings") || "[]");
  if (!bookings.length) {
    $list.html(`<li class="list-group-item">No bookings yet.</li>`);
    return;
  }
  bookings.forEach((book, i) => {
    list.append(`
      <li class="list-group-item d-flex justify-content-between align-items-center">
        <span>✈️ ${book.name} – ${book.from} → ${book.to} on ${book.date}</span>
      </li>
    `);
  });
});
