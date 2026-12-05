<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#244b30">
  <meta name="color-scheme" content="light">

  <title>MavunoBridge | Buy and sell farm produce in Kenya</title>
  <meta name="description" content="MavunoBridge connects Kenyan farmers, buyers and service providers. Buy, sell and compare prices for produce, livestock, inputs and tools.">

  <!-- Favicon -->
  <link rel="icon" type="image/png" href="images/favicon.png">
  <link rel="apple-touch-icon" href="images/favicon.png">

  <link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
  <link rel="preconnect" href="https://resnpxiewhovnwewjopt.supabase.co" crossorigin>
  <link rel="preconnect" href="https://images.unsplash.com">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>

  <link
    href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap"
    rel="stylesheet"
  >

  <!-- Stylesheet (version bumped so browsers load the new footer styles) -->
  <link rel="stylesheet" href="style.css?v=27">

  <!-- Homepage banner: our own photo -->
  <style>
    .hero-visual {
      background-image:
        linear-gradient(0deg, rgba(20, 48, 28, 0.17), transparent 52%),
        url("images/hero.jpg") !important;
    }
  </style>

  <!-- Website tour -->
  <script src="website-tour.js?v=25" defer></script>

  <!-- Marketplace scripts -->
  <script src="ai-config.js?v=25" defer></script>
  <!-- Supabase (must load before app.js) -->
  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2" defer></script>
  <script src="supabase-config.js" defer></script>
  <script src="mb-db.js?v=25" defer></script>
  <script src="notifications.js?v=25" defer></script>
  <script src="app.js?v=28" defer></script>
  <script src="ratings.js?v=25" defer></script>
  <script src="buyer-guide.js?v=25" defer></script>

  <!-- Moves the floating guide buttons into the marketplace section -->
  <script src="guide-dock.js?v=25" defer></script>
</head>

<body>
  <a class="skip-link" href="#marketplace">Skip to marketplace</a>

  <!-- ==================== HEADER ==================== -->
  <header class="topbar" id="top">
    <a href="#top" class="brand" aria-label="MavunoBridge home">
      <span class="brand-mark" aria-hidden="true">M</span>
      <span class="brand-name">
        Mavuno<span class="brand-green">Bridge</span>
      </span>
    </a>

    <button
      id="menuButton"
      class="menu-button"
      type="button"
      aria-label="Open navigation"
      aria-expanded="false"
      aria-controls="mainNav"
    >
      <span aria-hidden="true">☰</span>
    </button>

    <nav class="main-nav" id="mainNav" aria-label="Main navigation">
      <a href="#marketplace">Marketplace</a>
      <a href="my-listings.html">My Listings</a>
      <a href="orders.html">Orders</a>
      <a href="smart-assist.html">Smart Assist</a>
      <a href="sacco.html">SACCO Hub</a>
      <a href="buyer-requests.html">Buyer Requests</a>
      <a href="messages.html">Messages</a>
    </nav>

    <div class="header-actions">
      <div class="language-control">
        <label class="language-label" for="languageSelect">Language</label>
        <select id="languageSelect" aria-label="Choose language">
          <option value="mix">Sheng + English</option>
          <option value="en">English</option>
          <option value="sw">Kiswahili</option>
        </select>
      </div>

      <button
        type="button"
        id="openGuideButton"
        class="outline-btn"
        aria-label="Open buyer and farmer guide"
      >
        Help Guide
      </button>

      <a href="login.html" id="authLink" class="outline-btn">
        Sign in
      </a>

      <div id="userChip" class="user-chip hidden">
        <span id="userGreeting"></span>
        <button type="button" id="signOutButton" class="text-btn">
          Sign out
        </button>
      </div>

      <button
        type="button"
        id="cartButton"
        class="cart-button outline-btn"
        aria-haspopup="dialog"
        aria-controls="cartModal"
      >
        <span aria-hidden="true">🛒</span>
        <span>Cart</span>
        <span id="cartCount" class="cart-count">0</span>
      </button>
    </div>
  </header>

  <main>
    <!-- ==================== HERO ==================== -->
    <section class="hero" aria-labelledby="heroTitle">
      <div class="hero-content">
        <span class="eyebrow">
          KENYA'S FARM-TO-MARKET PLATFORM
        </span>

        <h1 id="heroTitle">
          Good harvests deserve
          <span>better markets.</span>
        </h1>

        <p class="hero-description">
          Connect directly with farmers, compare produce, discover farm
          services and grow your biashara. Yote in one place.
        </p>

        <div class="hero-buttons">
          <button type="button" id="heroSellButton" class="primary-btn">
            + Sell your produce
          </button>

          <a href="#marketplace" class="outline-btn">
            Explore marketplace →
          </a>
        </div>

        <div class="hero-stats" aria-label="Platform highlights">
          <div class="hero-stat">
            <strong>47</strong>
            <span>Kenyan counties</span>
          </div>

          <div class="hero-stat">
            <strong>14+</strong>
            <span>Farm categories</span>
          </div>

          <div class="hero-stat">
            <strong>Direct</strong>
            <span>Buyer connections</span>
          </div>
        </div>
      </div>

      <div
        class="hero-visual"
        role="img"
        aria-label="Fresh agricultural produce ready for market"
      ></div>
    </section>

    <!-- ==================== CATEGORIES ==================== -->
    <section
      class="category-section section-wrap"
      id="categories"
      aria-labelledby="categoryHeading"
    >
      <div class="section-heading">
        <div>
          <span class="eyebrow">FIND WHAT YOU NEED</span>
          <h2 id="categoryHeading">Explore categories</h2>
          <p>Chagua category uone products zinazopatikana.</p>
        </div>

        <button type="button" id="showAllButton" class="text-btn">
          View all products →
        </button>
      </div>

      <div id="categoryGrid" class="category-grid">
        <div class="category-loading">
          <span class="loading-dot"></span>
          Loading categories...
        </div>
      </div>
    </section>

    <!-- ==================== MARKETPLACE ==================== -->
    <section
      class="marketplace section-wrap"
      id="marketplace"
      aria-labelledby="marketplaceHeading"
    >
      <div class="section-heading marketplace-heading">
        <div>
          <span class="eyebrow">FRESH FROM THE FARM</span>
          <h2 id="marketplaceHeading">Marketplace</h2>
          <p id="marketHint">
            Discover products and services from Kenyan sellers.
          </p>
        </div>

        <div class="heading-actions">
          <button
            type="button"
            class="outline-btn"
            data-open-guide="buyer"
          >
            Buyer + Farmer Guide
          </button>

          <button
            type="button"
            class="outline-btn"
            data-open-guide="website"
          >
            Website guide
          </button>

          <button type="button" id="sellButton" class="primary-btn">
            + Create listing
          </button>
        </div>
      </div>

      <!-- SEARCH AND FILTERS -->
      <div class="filters" aria-label="Marketplace search and filters">
        <label class="search-box">
          <span class="search-icon" aria-hidden="true">⌕</span>
          <input
            type="search"
            id="searchInput"
            placeholder="Search maize, beans, avocados..."
            aria-label="Search marketplace"
            autocomplete="off"
          >
        </label>

        <label class="filter-control">
          <span>Category</span>
          <select id="categoryFilter" aria-label="Filter by category">
            <option value="All">All Products</option>
          </select>
        </label>

        <label class="filter-control">
          <span>County</span>
          <select id="locationFilter" aria-label="Filter by county">
            <option value="All">All counties</option>
          </select>
        </label>

        <label class="filter-control">
          <span>Sale type</span>
          <select id="saleFilter" aria-label="Filter by sale type">
            <option value="All">All sale types</option>
            <option value="Retail">Retail</option>
            <option value="Bulk">Bulk</option>
            <option value="Both">Retail + bulk</option>
          </select>
        </label>

        <label class="filter-control">
          <span>Price check</span>
          <select id="fairPriceFilter" aria-label="Filter by market price check">
            <option value="All">All price ranges</option>
            <option value="within">Fair price</option>
            <option value="below">Below market</option>
            <option value="above">Above market / unfairly priced</option>
            <option value="no-guide">No price data</option>
          </select>
        </label>

        <label class="filter-control">
          <span>Sort by</span>
          <select id="sortFilter" aria-label="Sort listings">
            <option value="recommended">Recommended</option>
            <option value="newest">Newest</option>
            <option value="price-low">Price: low to high</option>
            <option value="price-high">Price: high to low</option>
          </select>
        </label>

        <button
          type="button"
          id="clearFiltersButton"
          class="outline-btn clear-filters"
        >
          Clear filters
        </button>
      </div>

      <!-- The live market trends panel is added here by app.js. -->

      <!-- RESULTS -->
      <div class="result-row">
        <span id="resultCount" aria-live="polite">
          Loading listings...
        </span>

        <span id="activeCategory" class="active-category"></span>
      </div>

      <div
        id="listingGrid"
        class="listing-grid"
        aria-live="polite"
        aria-busy="true"
      >
        <div class="listing-loading">
          <span class="loading-dot"></span>
          <p>Loading marketplace listings...</p>
        </div>
      </div>

      <!-- EMPTY SEARCH RESULTS -->
      <div id="emptyState" class="empty-state hidden">
        <div class="empty-icon" aria-hidden="true">🌾</div>

        <h3>No listings found</h3>

        <p>
          Try another search or filter, ama create a new listing.
        </p>

        <div class="empty-actions">
          <button
            type="button"
            id="emptySellButton"
            class="primary-btn"
          >
            Create a listing
          </button>

          <button
            type="button"
            id="emptyRequestButton"
            class="outline-btn"
          >
            Post a buyer request
          </button>
        </div>
      </div>
    </section>

    <!-- ==================== DESTINATIONS ==================== -->
    <section
      class="feature-area section-wrap"
      aria-labelledby="featureHeading"
    >
      <div class="section-heading">
        <div>
          <span class="eyebrow">MORE THAN A MARKETPLACE</span>
          <h2 id="featureHeading">Tools for your farming journey</h2>
          <p>
            Need help with crops, savings or a buyer? Choose where to go.
          </p>
        </div>

        <button
          type="button"
          class="outline-btn"
          id="openGuideFromFeatures"
        >
          Open website guide
        </button>
      </div>

      <div class="feature-strip">
        <article class="destination-card">
          <div class="destination-icon" aria-hidden="true">🌦️</div>
          <h3>Smart Assist</h3>
          <p>
            Explore crop planning, pest guidance and farm questions.
          </p>
          <a href="smart-assist.html">
            Open Smart Assist →
          </a>
          <button
            class="outline-btn destination-guide-button"
            type="button"
            data-guide-go="smart-assist"
          >
            Take me there
          </button>
        </article>

        <article class="destination-card">
          <div class="destination-icon" aria-hidden="true">🤝</div>
          <h3>SACCO Hub</h3>
          <p>
            Join or start a savings group and keep records of savings and loans.
          </p>
          <a href="sacco.html">
            Open SACCO Hub →
          </a>
          <button
            class="outline-btn destination-guide-button"
            type="button"
            data-guide-go="sacco"
          >
            Take me there
          </button>
        </article>

        <article class="destination-card">
          <div class="destination-icon" aria-hidden="true">📦</div>
          <h3>Buyer Requests</h3>
          <p>
            Explore buyer requests and see what products people need.
          </p>
          <a href="buyer-requests.html">
            Open request board →
          </a>
          <button
            class="outline-btn destination-guide-button"
            type="button"
            data-guide-go="requests"
          >
            Take me there
          </button>
        </article>
      </div>
    </section>
  </main>

  <!-- ==================== CREATE LISTING MODAL ==================== -->
  <div
    id="listingModal"
    class="modal hidden"
    role="dialog"
    aria-modal="true"
    aria-labelledby="listingModalTitle"
  >
    <div class="modal-card">
      <button
        type="button"
        class="modal-close"
        data-close="listingModal"
        aria-label="Close listing form"
      >
        ×
      </button>

      <span class="eyebrow">JOIN THE MARKETPLACE</span>
      <h2 id="listingModalTitle">Create a listing</h2>

      <p class="modal-intro">
        Jaza details zako. Fields marked * are required.
      </p>

      <form id="listingForm">
        <div class="form-grid">
          <label>
            Product or service name *
            <input
              id="productName"
              name="productName"
              type="text"
              maxlength="80"
              placeholder="e.g. Rosecoco Beans"
              autocomplete="off"
              list="productNameSuggestions"
              required
            >
            <datalist id="productNameSuggestions">
              <option value="Tomatoes"></option>
              <option value="Hass avocado"></option>
              <option value="Maize"></option>
            </datalist>
          </label>

          <label>
            Category *
            <select id="productCategory" name="productCategory" required>
              <option value="">Choose a category</option>
            </select>
          </label>

          <label>
            County *
            <select id="productCounty" name="productCounty" required>
              <option value="">Choose a county</option>
            </select>
          </label>

          <label>
            Town or area
            <input
              id="productTown"
              name="productTown"
              type="text"
              maxlength="80"
              placeholder="e.g. Limuru"
            >
          </label>

          <label>
            Quantity available *
            <input
              id="productQuantity"
              name="productQuantity"
              type="text"
              maxlength="60"
              placeholder="e.g. 50 kg"
              required
            >
          </label>

          <label>
            Price in KSh *
            <input
              id="productPrice"
              name="productPrice"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="e.g. 80"
              required
            >
          </label>

          <label>
            Price unit *
            <select id="productPriceUnit" name="productPriceUnit" required>
              <option value="kg">Per kg</option>
              <option value="piece">Per piece</option>
              <option value="bag">Per bag</option>
              <option value="bunch">Per bunch</option>
              <option value="tray">Per tray</option>
              <option value="litre">Per litre</option>
              <option value="animal">Per animal</option>
              <option value="service">Per service</option>
              <option value="unit">Per unit</option>
            </select>
          </label>

          <label>
            Sale type *
            <select id="productSaleType" name="productSaleType" required>
              <option value="Retail">Retail</option>
              <option value="Bulk">Bulk</option>
              <option value="Both">Retail + bulk</option>
            </select>
          </label>

          <label>
            Your name or farm name *
            <input
              id="sellerName"
              name="sellerName"
              type="text"
              maxlength="80"
              placeholder="Your farm or business name"
              autocomplete="organization"
              required
            >
          </label>

          <label>
            Phone number *
            <input
              id="sellerPhone"
              name="sellerPhone"
              type="tel"
              maxlength="20"
              placeholder="0712345678"
              autocomplete="tel"
              required
            >
            <small>Use a Kenyan phone number, e.g. 0712345678.</small>
          </label>

          <label>
            Condition
            <select id="productCondition" name="productCondition">
              <option value="Fresh / good condition">Fresh / good condition</option>
              <option value="Dry">Dry</option>
              <option value="Processed">Processed</option>
              <option value="Used">Used</option>
              <option value="Other">Other</option>
            </select>
          </label>

          <label>
            Harvest date (optional)
            <input
              id="productHarvestDate"
              name="productHarvestDate"
              type="date"
            >
          </label>

          <label class="wide">
            Product photo (optional)
            <input
              id="productImage"
              name="productImage"
              type="file"
              accept="image/jpeg,image/png,image/webp"
            >
            <small>
              Choose a clear photo of the actual item. It is resized
              before uploading.
            </small>
          </label>

          <label class="wide">
            Description
            <textarea
              id="productDescription"
              name="productDescription"
              rows="4"
              maxlength="500"
              placeholder="Describe the product, packaging, delivery or harvest."
            ></textarea>
          </label>
        </div>

        <p
          id="listingError"
          class="form-error hidden"
          role="alert"
          aria-live="assertive"
        ></p>

        <div class="modal-actions">
          <button
            type="button"
            class="outline-btn"
            data-close="listingModal"
          >
            Cancel
          </button>

          <button
            type="submit"
            id="publishListingButton"
            class="primary-btn"
          >
            Publish listing
          </button>
        </div>

        <p class="demo-note modal-demo-note">
          You must be signed in to post. Your listing is saved online and
          is visible to all visitors.
        </p>
      </form>
    </div>
  </div>

  <!-- ==================== SHOPPING CART MODAL ==================== -->
  <div
    id="cartModal"
    class="modal hidden"
    role="dialog"
    aria-modal="true"
    aria-labelledby="cartTitle"
  >
    <div class="modal-card cart-modal-card">
      <button
        type="button"
        class="modal-close"
        data-close="cartModal"
        aria-label="Close cart"
      >
        ×
      </button>

      <span class="eyebrow">YOUR SELECTIONS</span>
      <h2 id="cartTitle">Shopping cart</h2>

      <div id="cartItems" class="cart-items">
        <p>Your cart is empty.</p>
      </div>

      <div class="modal-actions">
        <button
          type="button"
          class="outline-btn"
          data-close="cartModal"
        >
          Continue shopping
        </button>

        <button
          type="button"
          id="clearCartButton"
          class="outline-btn"
        >
          Clear cart
        </button>
      </div>

      <p class="demo-note modal-demo-note">
        Your cart is saved on this device. Send an order request to the seller to buy.
      </p>
    </div>
  </div>

  <!-- ==================== FEEDBACK ==================== -->
  <div
    id="toast"
    class="toast"
    role="status"
    aria-live="polite"
  ></div>

  <!-- ==================== FOOTER ==================== -->
  <footer class="site-footer">
    <p class="footer-safety">For your safety, confirm the seller and inspect the goods before you pay. MavunoBridge does not handle payments.</p>
    <p class="footer-rights">© 2026 MavunoBridge. All rights reserved. · Made for Kenyan agriculture.</p>
    <p class="footer-legal">The MavunoBridge name, logo, design and code may not be copied or reused without written permission.</p>
  </footer>

  <script>
    (() => {
      // Make the destination-card buttons work as direct page links.
      const destinations = {
        "smart-assist": "smart-assist.html",
        sacco: "sacco.html",
        requests: "buyer-requests.html"
      };

      document.querySelectorAll("[data-guide-go]").forEach(button => {
        button.addEventListener("click", () => {
          const destination = destinations[button.dataset.guideGo];

          if (destination) {
            window.location.href = destination;
          }
        });
      });
    })();
  </script>
</body>
</html>
