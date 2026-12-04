/* Default content for Sola Bistro & Wine Bar.
   The website shows this content when Supabase is not connected yet.
   After you connect Supabase, all content is edited from the Admin panel
   (this same content is loaded into the database by supabase/setup.sql). */

const U = (id, w = 1600) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=75`;

window.SOLA_DEFAULT = {
  settings: {
    name: "Sola Bistro & Wine Bar",
    short_name: "Sola",
    tagline: "Delicious Food. Great Wine.",
    intro:
      "A European-inspired bistro and wine bar on St. Pete Beach — seasonal plates, house-made burrata and cured pancetta, Armenian-style khorovats, and a wine list made for lingering.",
    about_title: "A little corner of Europe on Gulf Boulevard",
    about_text:
      "Sola is an eclectic neighborhood bistro where classic French, Italian, Greek and Armenian cooking meet Gulf Coast ease. We make what we can in house — burrata, pancetta, pâté of the week — and pair it with wines chosen to make every plate better.\n\nSettle in on the patio, catch live music, and share a board of cheese and charcuterie. Whether it's date night or dinner with the whole family (high chairs and a children's menu are ready), you'll be treated like a regular from the first visit.",
    phone: "+1 727-360-7500",
    email: "Wine@SolaBistroStPete.com",
    address: "6700 Gulf Blvd, St Pete Beach, FL 33706",
    maps_link: "https://goo.gl/maps/eQ7fQC3yAGn",
    hours: "Monday – Saturday: 5:00 PM – 10:00 PM\nSunday: Closed",
    price_range: "$40–90 per person",
    features: "Outdoor seating\nLive music\nFull wine bar\nHigh chairs & children's menu",
    announcement: "Open Monday – Saturday, 5–10 PM · Reservations 727-360-7500",
    announcement_active: true,
    google_rating: "4.7",
    google_reviews: "555",
    facebook_rating: "5.0",
    facebook_reviews: "146",
    facebook_url: "https://www.facebook.com/solastpete/",
    tripadvisor_url:
      "https://www.tripadvisor.com/Restaurant_Review-g34606-d9748655-Reviews-Sola_Bistro_Wine_Bar-St_Pete_Beach_Florida.html",
    instagram_url: "",
    award: "TripAdvisor Certificate of Excellence",
    menu_notes:
      "A 20% gratuity may be added to parties of 6 or more.\n$10 sharing charge.\nChildren's menu available.",
    reservation_note:
      "Reservations are confirmed by phone or email. For parties larger than 8, please call us.",
  },

  slides: [
    {
      title: "Delicious Food. Great Wine.",
      subtitle: "European bistro cooking and a wine bar made for lingering — on St. Pete Beach.",
      image_url: U("photo-1414235077428-338989a2e8c0"),
      cta_label: "Reserve a table",
      cta_link: "#reserve",
      sort: 1,
      active: true,
    },
    {
      title: "Pour something wonderful",
      subtitle: "Old-world bottles, coastal evenings, and a glass that fits every plate.",
      image_url: U("photo-1510812431401-41d2bd2722f3"),
      cta_label: "See the menu",
      cta_link: "#menu",
      sort: 2,
      active: true,
    },
    {
      title: "Made in house, every night",
      subtitle: "House-made burrata, cured pancetta, and a pâté of the week.",
      image_url: U("photo-1544025162-d76694265947"),
      cta_label: "Explore the menu",
      cta_link: "#menu",
      sort: 3,
      active: true,
    },
    {
      title: "Patio nights & live music",
      subtitle: "Outdoor tables, good company and live music on Gulf Boulevard.",
      image_url: U("photo-1517248135467-4c7edcad34c4"),
      cta_label: "Plan your visit",
      cta_link: "#visit",
      sort: 4,
      active: true,
    },
  ],

  categories: [
    { key: "soups", name: "Soup & Salads", description: "", sort: 1 },
    { key: "starters", name: "Starters", description: "Made for sharing.", sort: 2 },
    { key: "mains", name: "Mains", description: "", sort: 3 },
    { key: "board", name: "Cheese & Charcuterie", description: "Ask your server for today's meat and cheese selections.", sort: 4 },
    { key: "sides", name: "Sides", description: "", sort: 5 },
    { key: "desserts", name: "Desserts", description: "", sort: 6 },
  ],

  items: [
    { cat: "soups", name: "Soup of the Day", description: "Ask your server for today's soup.", price: 8 },
    { cat: "soups", name: "House Salad", image_url: U("photo-1540189549336-e6e99c3679fe", 400), description: "Organic super greens, red onion, cherry tomatoes, crème fraîche blue cheese vinaigrette, pine nuts.", price: 10, tags: ["vegetarian"] },
    { cat: "soups", name: "Gaya's Salad", image_url: U("photo-1540189549336-e6e99c3679fe", 400), description: "Organic super greens, bell peppers, tomatoes, Spanish onion, avocado, cilantro, lemon juice, EVOO.", price: 11, tags: ["vegan"] },

    { cat: "starters", name: "Shrimp & Polenta", description: "Parmesan and spinach polenta, chili-garlic butter.", price: 18 },
    { cat: "starters", name: "Moules Marinières", description: "Mussels, shallots, garlic, white wine, crème fraîche, herbs.", price: 19 },
    { cat: "starters", name: "Burrata Caprese", description: "House-made burrata, tomatoes, basil, EVOO, balsamic reduction.", price: 17, tags: ["vegetarian", "house-made"] },
    { cat: "starters", name: "Beef Carpaccio", description: "Arugula, Parmigiano-Reggiano, pomegranate, black pepper, EVOO.", price: 20 },
    { cat: "starters", name: "Figs & Chorizo", description: "Caramelized onions, toasted pine nuts, balsamic, pomegranate.", price: 16 },
    { cat: "starters", name: "Pork Belly", description: "Brined, braised, crisped — Sriracha, honey, arugula daikon salad.", price: 16 },
    { cat: "starters", name: "Sola Wings", description: "Crispy baked, pineapple, Sriracha, blue cheese crumbles.", price: 15 },
    { cat: "starters", name: "Pâté", description: "Ask your server for the pâté of the week.", price: 16, tags: ["house-made"] },

    { cat: "mains", name: "Sterling's Rib Eye", image_url: U("photo-1544025162-d76694265947", 400), description: "16 oz. Certified Angus Beef, Maker's Mark au poivre sauce, black peppercorns, roasted vegetables.", price: 49, tags: ["signature"] },
    { cat: "mains", name: "Bucatini alla Carbonara", image_url: U("photo-1473093295043-cdd812d0e601", 400), description: "House-cured pancetta, egg yolk, Pecorino Romano, black pepper.", price: 24 },
    { cat: "mains", name: "Cast Iron Chicken", description: "Half chicken roasted, charred lemon, salsa verde, rosemary fingerling potatoes.", price: 27 },
    { cat: "mains", name: "Lapin à la Moutarde", description: "Rabbit, shallots, garlic, white wine, Dijon and stone-ground mustards, cream, rosemary fingerling potatoes.", price: 29 },
    { cat: "mains", name: "Pork Khorovats", description: "Armenian-style marinated and grilled Duroc pork shoulder, thin-sliced onions, cilantro, pomegranate, fire-roasted eggplant salad.", price: 28, tags: ["signature"] },
    { cat: "mains", name: "Grouper Mykonos", description: "Pan-seared, tomatoes, feta, garlic-sautéed spinach, risotto.", price: 36 },
    { cat: "mains", name: "Filet Mignon", image_url: U("photo-1544025162-d76694265947", 400), description: "8 oz., grilled to temperature, mushroom blue cheese sauce, rosemary fingerling potatoes.", price: 44 },

    { cat: "board", name: "Choice of Two", description: "", price: 18 },
    { cat: "board", name: "Choice of Three", description: "", price: 21 },
    { cat: "board", name: "Choice of Four", description: "", price: 25 },
    { cat: "board", name: "Choice of Five", description: "", price: 30 },

    { cat: "sides", name: "Rosemary Fingerling Potatoes", description: "", price: 9 },
    { cat: "sides", name: "Roasted Vegetables", description: "", price: 9 },
    { cat: "sides", name: "Risotto", description: "", price: 9 },
    { cat: "sides", name: "Sautéed Spinach", description: "", price: 9 },
    { cat: "sides", name: "Fire-Roasted Eggplant Salad", description: "", price: 10 },
    { cat: "sides", name: "Grilled Asparagus", description: "", price: 10 },
    { cat: "sides", name: "Spinach Polenta", description: "", price: 9 },
    { cat: "sides", name: "Sautéed Mushrooms", description: "", price: 10 },

    { cat: "desserts", name: "Honeycomb Cake", description: "", price: 10 },
    { cat: "desserts", name: "Crème Brûlée", description: "", price: 10 },
  ],

  events: [
    {
      title: "Live Music",
      event_date: null,
      event_time: "Evenings",
      description: "Live music on select nights. Follow us on Facebook or call for this week's lineup.",
      image_url: U("photo-1470337458703-46ad1756a187", 900),
      active: true,
    },
    {
      title: "Private Parties & Groups",
      event_date: null,
      event_time: "Mon – Sat",
      description: "Celebrating something? We host birthdays, rehearsal dinners and group dinners. Call us to plan your menu.",
      image_url: U("photo-1559339352-11d035aa65de", 900),
      active: true,
    },
  ],

  gallery: [
    { image_url: U("photo-1414235077428-338989a2e8c0", 900), caption: "Dinner at Sola" },
    { image_url: U("photo-1510812431401-41d2bd2722f3", 900), caption: "Wine bar" },
    { image_url: U("photo-1544025162-d76694265947", 900), caption: "From the grill" },
    { image_url: U("photo-1517248135467-4c7edcad34c4", 900), caption: "The dining room" },
    { image_url: U("photo-1473093295043-cdd812d0e601", 900), caption: "Fresh pasta" },
    { image_url: U("photo-1540189549336-e6e99c3679fe", 900), caption: "Garden-fresh salads" },
  ],
};
