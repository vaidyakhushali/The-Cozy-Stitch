import { useState } from "react";
import { motion } from "framer-motion";
import {
  Sparkles,
  Upload,
  Image as ImageIcon,
  X,
  CheckCircle,
  MessageCircle,
  Heart,
  ArrowRight,
} from "lucide-react";
import { API_BASE_URL } from "../config/api";
import "../styles/CustomOrders.css";

const WHATSAPP_NUMBER = ""; //*Add business number with country code later.

const productTypes = [
  "Bouquet",
  "Bag",
  "Plushie",
  "Keychain",
  "Home Decor",
  "Accessories",
];

const yarnColors = [
  "Baby Pink",
  "Blush Pink",
  "Ivory",
  "Cream",
  "Lavender",
  "Peach",
  "Pastel Yellow",
  "Red",
  "Sage Green",
  "Chocolate Brown",
  "Black",
  "White",
  "Caramel",
  "Grey",
  "Beige",
  "Other",
];

const initialForm = {
  full_name: "",
  email: "",
  whatsapp_number: "",
  product_type: "",
  customization_details: "",
  preferred_yarn_color: "",
  quantity: "1",
  budget: "",
  required_delivery_date: "",
};

function CustomOrders() {
  const [form, setForm] = useState(initialForm);
  const [referenceImage, setReferenceImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [orderId, setOrderId] = useState(null);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Please upload a JPG, PNG or WEBP image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must not exceed 5 MB.");
      event.target.value = "";
      return;
    }

    setError("");
    setReferenceImage(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const removeImage = () => {
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }

    setReferenceImage(null);
    setImagePreview("");

    const input = document.getElementById("reference_image");

    if (input) input.value = "";
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      const formData = new FormData();

      Object.entries(form).forEach(([key, value]) => {
        if (value !== "") {
          formData.append(key, value);
        }
      });

      if (referenceImage) {
        formData.append("reference_image", referenceImage);
      }

      const token = localStorage.getItem("token");

      const response = await fetch(`${API_BASE_URL}/custom-orders`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to submit your request.");
      }

      setOrderId(data.orderId);
      setSuccess(true);

      setForm(initialForm);
      removeImage();

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const openWhatsApp = () => {
    if (!WHATSAPP_NUMBER) {
      alert("Our WhatsApp contact number will be available soon.");
      return;
    }

    const message = encodeURIComponent(
      `Hello! I would like to discuss a custom crochet order. ${
        orderId ? `My request ID is #${orderId}.` : ""
      }`,
    );

    window.open(
      `https://wa.me/${WHATSAPP_NUMBER}?text=${message}`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  return (
    <main className="custom-orders-page">
      {/* HERO */}
      <section className="custom-hero">
        <div className="custom-hero-glow" />

        <motion.div
          className="custom-hero-content"
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
        >
          <span className="custom-eyebrow">
            <Sparkles size={15} />
            MADE JUST FOR YOU
          </span>

          <h1>
            Your Idea,
            <br />
            <span>Our Little Creation.</span>
          </h1>

          <p>
            Dreaming of something special? Tell us what you have in mind and
            we'll bring your crochet vision to life, one stitch at a time.
          </p>

          <a href="#custom-request-form" className="custom-hero-button">
            Create Your Custom Order <ArrowRight size={17} />
          </a>
        </motion.div>

        <div className="custom-hero-decoration">
          <Heart size={27} />
          <span>Handmade with love</span>
        </div>
      </section>

      {/* INTRODUCTION */}
      <section className="custom-intro">
        <span className="custom-section-label">
          A LITTLE ABOUT CUSTOM ORDERS
        </span>

        <h2>
          Made with your
          <span> imagination.</span>
        </h2>

        <p>
          Choose your favourite colours, describe your dream design, and share a
          reference image. We'll review your idea and get back to you with the
          details.
        </p>
      </section>

      {/* SUCCESS MESSAGE */}
      {success ? (
        <motion.section
          className="custom-success"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <CheckCircle size={55} />

          <span className="custom-section-label">REQUEST RECEIVED</span>

          <h2>Your little dream is on its way!</h2>

          <p>
            Thank you for choosing The Cozy Stitch. We've received your custom
            order request and will review your requirements.
          </p>

          <div className="custom-order-number">Request ID: #{orderId}</div>

          <button
            type="button"
            className="custom-whatsapp-button"
            onClick={openWhatsApp}
          >
            <MessageCircle size={19} />
            Contact us on WhatsApp
          </button>

          <button
            type="button"
            className="custom-reset-button"
            onClick={() => {
              setSuccess(false);
              setOrderId(null);
            }}
          >
            Submit another request
          </button>
        </motion.section>
      ) : (
        /* CUSTOM ORDER FORM */
        <motion.section
          id="custom-request-form"
          className="custom-form-section"
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
        >
          <div className="custom-form-heading">
            <span className="custom-section-label">LET'S MAKE IT PERSONAL</span>
            <h2>Tell us your idea</h2>
            <p>Fill in the details below and we'll take it from here.</p>
          </div>

          <form onSubmit={handleSubmit} className="custom-order-form">
            {/* CUSTOMER DETAILS */}
            <div className="custom-form-group">
              <div className="custom-form-group-heading">
                <span>01</span>
                <h3>Your Details</h3>
              </div>

              <div className="custom-fields-grid">
                <div className="custom-field">
                  <label htmlFor="full_name">
                    Full Name <span>*</span>
                  </label>
                  <input
                    id="full_name"
                    name="full_name"
                    value={form.full_name}
                    onChange={handleChange}
                    placeholder="Your name"
                    maxLength={150}
                    required
                  />
                </div>

                <div className="custom-field">
                  <label htmlFor="email">
                    Email Address <span>*</span>
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="you@example.com"
                    maxLength={255}
                    required
                  />
                </div>

                <div className="custom-field custom-field-full">
                  <label htmlFor="whatsapp_number">
                    WhatsApp Number <span>*</span>
                  </label>
                  <input
                    id="whatsapp_number"
                    name="whatsapp_number"
                    type="tel"
                    value={form.whatsapp_number}
                    onChange={handleChange}
                    placeholder="Your WhatsApp number with country code"
                    maxLength={20}
                    required
                  />
                </div>
              </div>
            </div>

            {/* PRODUCT DETAILS */}
            <div className="custom-form-group">
              <div className="custom-form-group-heading">
                <span>02</span>
                <h3>Your Dream Creation</h3>
              </div>

              <div className="custom-field">
                <label htmlFor="product_type">
                  What would you like us to make? <span>*</span>
                </label>

                <select
                  id="product_type"
                  name="product_type"
                  value={form.product_type}
                  onChange={handleChange}
                  required
                >
                  <option value="">Choose a product type</option>

                  {productTypes.map((type) => (
                    <option value={type} key={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div className="custom-field custom-description-field">
                <label htmlFor="customization_details">
                  Describe your custom design <span>*</span>
                </label>

                <textarea
                  id="customization_details"
                  name="customization_details"
                  value={form.customization_details}
                  onChange={handleChange}
                  placeholder="Tell us about the design, size, style, special details or anything else you have in mind..."
                  rows={6}
                  maxLength={3000}
                  required
                />

                <span className="custom-character-count">
                  {form.customization_details.length}/3000
                </span>
              </div>

              <div className="custom-field">
                <label>Preferred Yarn Colour</label>

                <div className="custom-color-options">
                  {yarnColors.map((color) => (
                    <button
                      type="button"
                      key={color}
                      className={`custom-color-option ${
                        form.preferred_yarn_color === color ? "selected" : ""
                      }`}
                      onClick={() =>
                        setForm((previous) => ({
                          ...previous,
                          preferred_yarn_color:
                            previous.preferred_yarn_color === color
                              ? ""
                              : color,
                        }))
                      }
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>

              {/* REFERENCE IMAGE */}
              <div className="custom-field">
                <label>Reference Image</label>

                <p className="custom-upload-description">
                  Have a picture of what you want? Upload it here.
                </p>

                <label htmlFor="reference_image" className="custom-upload-area">
                  <Upload size={25} />

                  <strong>Click to upload an image</strong>

                  <span>JPG, PNG or WEBP · Maximum 5 MB</span>

                  <input
                    id="reference_image"
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    onChange={handleImageChange}
                  />
                </label>

                {imagePreview && (
                  <div className="custom-image-preview">
                    <img src={imagePreview} alt="Selected reference" />

                    <div>
                      <ImageIcon size={16} />
                      <span>{referenceImage?.name}</span>
                    </div>

                    <button
                      type="button"
                      onClick={removeImage}
                      aria-label="Remove reference image"
                    >
                      <X size={17} />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* ORDER PREFERENCES */}
            <div className="custom-form-group">
              <div className="custom-form-group-heading">
                <span>03</span>
                <h3>Order Preferences</h3>
              </div>

              <div className="custom-fields-grid">
                <div className="custom-field">
                  <label htmlFor="quantity">Quantity</label>
                  <input
                    id="quantity"
                    name="quantity"
                    type="number"
                    min="1"
                    max="100"
                    value={form.quantity}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="custom-field">
                  <label htmlFor="budget">Your Budget (₹)</label>
                  <input
                    id="budget"
                    name="budget"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.budget}
                    onChange={handleChange}
                    placeholder="Enter your budget"
                  />
                </div>

                <div className="custom-field custom-field-full">
                  <label htmlFor="required_delivery_date">
                    Preferred Delivery Date
                  </label>
                  <input
                    id="required_delivery_date"
                    name="required_delivery_date"
                    type="date"
                    min={new Date().toLocaleDateString("en-CA")}
                    value={form.required_delivery_date}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </div>

            {/* ERROR */}
            {error && (
              <div className="custom-error-message" role="alert">
                {error}
              </div>
            )}

            {/* SUBMIT */}
            <div className="custom-submit-area">
              <p>
                <Heart size={14} />
                Every creation is handmade with love.
              </p>

              <button
                type="submit"
                className="custom-submit-button"
                disabled={loading}
              >
                {loading
                  ? "Submitting your request..."
                  : "Submit Custom Request"}
                {!loading && <ArrowRight size={18} />}
              </button>
            </div>
          </form>
        </motion.section>
      )}

      {/* WHATSAPP CONTACT */}
      <section className="custom-contact-section">
        <MessageCircle size={28} />

        <h2>Have a question?</h2>

        <p>
          We'd love to hear from you. Get in touch with us about your crochet
          ideas.
        </p>

        <button
          type="button"
          className="custom-contact-button"
          onClick={openWhatsApp}
        >
          Chat with us <ArrowRight size={17} />
        </button>
      </section>
    </main>
  );
}

export default CustomOrders;
