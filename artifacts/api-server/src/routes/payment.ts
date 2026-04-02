import { Router, type IRouter, type Request, type Response } from "express";
import Razorpay from "razorpay";

const router: IRouter = Router();

function getRazorpay() {
  const keyId = process.env["RAZORPAY_KEY_ID"];
  const keySecret = process.env["RAZORPAY_KEY_SECRET"];
  if (!keyId || !keySecret) throw new Error("Razorpay keys not configured");
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

// Create Razorpay order
router.post("/create-order", async (req: Request, res: Response) => {
  try {
    const razorpay = getRazorpay();
    const order = await razorpay.orders.create({
      amount: 49900, // ₹499 in paise
      currency: "INR",
      receipt: `gstcopilot_${Date.now()}`,
      notes: { product: "GSTCopilot Extension License" },
    });
    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env["RAZORPAY_KEY_ID"],
    });
  } catch (err) {
    req.log.error({ err }, "Failed to create Razorpay order");
    res.status(500).json({ error: "Failed to create payment order" });
  }
});

// Redirect to Razorpay payment link
router.get("/pay", (_req: Request, res: Response) => {
  res.redirect(302, "https://rzp.io/rzp/VPKO7Nvp");
});

// Payment page — kept for reference but no longer the entry point
router.get("/pay-page", (_req: Request, res: Response) => {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>GSTCopilot — Purchase License</title>
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      background: #f0f4f8;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .card {
      background: #fff;
      border-radius: 16px;
      padding: 40px 36px;
      max-width: 420px;
      width: 90%;
      box-shadow: 0 4px 24px rgba(0,0,0,0.10);
      text-align: center;
    }
    .logo { font-size: 36px; margin-bottom: 10px; }
    h1 { font-size: 22px; color: #1a202c; margin-bottom: 6px; }
    .subtitle { color: #718096; font-size: 14px; margin-bottom: 28px; }
    .features { text-align: left; margin-bottom: 28px; }
    .feature {
      display: flex; align-items: center; gap: 10px;
      padding: 8px 0; color: #2d3748; font-size: 14px;
      border-bottom: 1px solid #edf2f7;
    }
    .feature:last-child { border-bottom: none; }
    .check { color: #38a169; font-weight: bold; font-size: 16px; }
    .price {
      font-size: 36px; font-weight: 700; color: #2d3748;
      margin-bottom: 4px;
    }
    .price span { font-size: 18px; color: #718096; font-weight: 400; }
    .price-note { color: #718096; font-size: 13px; margin-bottom: 28px; }
    .btn {
      display: block; width: 100%;
      background: #4f46e5; color: #fff;
      border: none; border-radius: 10px;
      padding: 14px 0; font-size: 16px; font-weight: 600;
      cursor: pointer; transition: background 0.2s;
    }
    .btn:hover { background: #4338ca; }
    .btn:disabled { background: #a0aec0; cursor: not-allowed; }
    .secure { color: #a0aec0; font-size: 12px; margin-top: 14px; }
    .error { color: #e53e3e; font-size: 13px; margin-top: 10px; display: none; }
  </style>
</head>
<body>
  <div class="card">
    <div class="logo">📊</div>
    <h1>GSTCopilot Extension</h1>
    <p class="subtitle">Lifetime License — One-time payment</p>

    <div class="features">
      <div class="feature"><span class="check">✓</span> Instant GSTIN validation</div>
      <div class="feature"><span class="check">✓</span> GST return filing assistant</div>
      <div class="feature"><span class="check">✓</span> Invoice & ITC reconciliation</div>
      <div class="feature"><span class="check">✓</span> Lifetime updates included</div>
    </div>

    <div class="price">₹499 <span>INR</span></div>
    <div class="price-note">One-time payment · License key sent to your email</div>

    <button class="btn" id="payBtn" onclick="startPayment()">
      Buy Now — Pay ₹499
    </button>
    <div class="error" id="errMsg"></div>
    <p class="secure">🔒 Secured by Razorpay · 256-bit SSL</p>
  </div>

  <script>
    async function startPayment() {
      const btn = document.getElementById('payBtn');
      const errMsg = document.getElementById('errMsg');
      btn.disabled = true;
      btn.textContent = 'Creating order...';
      errMsg.style.display = 'none';

      try {
        const res = await fetch('/api/create-order', { method: 'POST' });
        if (!res.ok) throw new Error('Failed to create order');
        const order = await res.json();

        const options = {
          key: order.keyId,
          amount: order.amount,
          currency: order.currency,
          name: 'GSTCopilot',
          description: 'Extension License',
          order_id: order.orderId,
          theme: { color: '#4f46e5' },
          handler: function(response) {
            window.location.href = 'https://web-builder-trio.replit.app/payment-success?payment_id=' + response.razorpay_payment_id;
          },
          modal: {
            ondismiss: function() {
              btn.disabled = false;
              btn.textContent = 'Buy Now — Pay ₹499';
            }
          }
        };

        const rzp = new Razorpay(options);
        rzp.on('payment.failed', function(response) {
          errMsg.textContent = 'Payment failed: ' + (response.error.description || 'Please try again.');
          errMsg.style.display = 'block';
          btn.disabled = false;
          btn.textContent = 'Buy Now — Pay ₹499';
        });
        rzp.open();
        btn.disabled = false;
        btn.textContent = 'Buy Now — Pay ₹499';

      } catch (err) {
        errMsg.textContent = 'Something went wrong. Please try again.';
        errMsg.style.display = 'block';
        btn.disabled = false;
        btn.textContent = 'Buy Now — Pay ₹499';
      }
    }
  </script>
</body>
</html>`;
  res.setHeader("Content-Type", "text/html");
  res.send(html);
});

// Payment success page
router.get("/payment-success", (_req: Request, res: Response) => {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Payment Successful — GSTCopilot</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      background: #f0f4f8;
      min-height: 100vh;
      display: flex; align-items: center; justify-content: center;
    }
    .card {
      background: #fff; border-radius: 16px; padding: 48px 36px;
      max-width: 420px; width: 90%;
      box-shadow: 0 4px 24px rgba(0,0,0,0.10); text-align: center;
    }
    .icon { font-size: 56px; margin-bottom: 16px; }
    h1 { font-size: 24px; color: #1a202c; margin-bottom: 12px; }
    p { color: #718096; font-size: 15px; line-height: 1.6; }
    .highlight { color: #38a169; font-weight: 600; }
    .note {
      background: #f0fff4; border: 1px solid #c6f6d5;
      border-radius: 10px; padding: 16px; margin-top: 24px;
      color: #276749; font-size: 14px; line-height: 1.6;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="icon">🎉</div>
    <h1>Payment Successful!</h1>
    <p>Thank you for purchasing <span class="highlight">GSTCopilot</span>.</p>
    <div class="note">
      Your license key is being generated and will be sent to your email shortly.<br/><br/>
      <strong>Check your inbox</strong> (and spam folder) for an email from GSTCopilot with your activation key.
    </div>
  </div>
</body>
</html>`;
  res.setHeader("Content-Type", "text/html");
  res.send(html);
});

// Free plan signup page — collects email, registers key, shows download link
router.get("/free-signup", (_req: Request, res: Response) => {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Try GSTCopilot Free</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      background: #f0f4f8;
      min-height: 100vh;
      display: flex; align-items: center; justify-content: center;
    }
    .card {
      background: #fff; border-radius: 16px; padding: 40px 36px;
      max-width: 420px; width: 90%;
      box-shadow: 0 4px 24px rgba(0,0,0,0.10); text-align: center;
    }
    .logo { font-size: 36px; margin-bottom: 10px; }
    h1 { font-size: 22px; color: #1a202c; margin-bottom: 6px; }
    .subtitle { color: #718096; font-size: 14px; margin-bottom: 28px; }
    .features { text-align: left; margin-bottom: 24px; }
    .feature {
      display: flex; align-items: center; gap: 10px;
      padding: 7px 0; color: #2d3748; font-size: 14px;
      border-bottom: 1px solid #edf2f7;
    }
    .feature:last-child { border-bottom: none; }
    .check { color: #38a169; font-weight: bold; font-size: 16px; }
    label { display: block; text-align: left; font-size: 13px; color: #4a5568; margin-bottom: 6px; font-weight: 500; }
    input[type="email"] {
      width: 100%; padding: 12px 14px; border: 1.5px solid #e2e8f0;
      border-radius: 8px; font-size: 15px; outline: none;
      transition: border-color 0.2s; margin-bottom: 14px;
    }
    input[type="email"]:focus { border-color: #4f46e5; }
    .btn {
      display: block; width: 100%;
      background: #4f46e5; color: #fff;
      border: none; border-radius: 10px;
      padding: 13px 0; font-size: 15px; font-weight: 600;
      cursor: pointer; transition: background 0.2s;
    }
    .btn:hover { background: #4338ca; }
    .btn:disabled { background: #a0aec0; cursor: not-allowed; }
    .error { color: #e53e3e; font-size: 13px; margin-top: 8px; display: none; }

    /* Success state */
    .success { display: none; }
    .success .icon { font-size: 48px; margin-bottom: 14px; }
    .success h2 { font-size: 20px; color: #1a202c; margin-bottom: 8px; }
    .success p { color: #718096; font-size: 14px; margin-bottom: 20px; line-height: 1.6; }
    .key-box {
      background: #f7fafc; border: 1.5px solid #e2e8f0; border-radius: 10px;
      padding: 14px 16px; margin-bottom: 20px; position: relative;
    }
    .key-label { font-size: 11px; color: #a0aec0; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 6px; }
    .key-value {
      font-family: 'Courier New', Courier, monospace;
      font-size: 13px; color: #2d3748; word-break: break-all; font-weight: 600;
    }
    .copy-btn {
      margin-top: 10px; background: none; border: 1.5px solid #e2e8f0;
      border-radius: 6px; padding: 6px 14px; font-size: 12px; color: #4a5568;
      cursor: pointer; transition: all 0.2s;
    }
    .copy-btn:hover { background: #edf2f7; }
    .download-btn {
      display: block; width: 100%;
      background: #38a169; color: #fff; border: none;
      border-radius: 10px; padding: 13px 0; font-size: 15px; font-weight: 600;
      cursor: pointer; text-decoration: none; transition: background 0.2s;
    }
    .download-btn:hover { background: #2f855a; }
    .note { color: #a0aec0; font-size: 12px; margin-top: 14px; }
  </style>
</head>
<body>
  <div class="card">
    <!-- Step 1: Email form -->
    <div id="formStep">
      <div class="logo">📊</div>
      <h1>Try GSTCopilot Free</h1>
      <p class="subtitle">5 free GSTIN checks · No credit card needed</p>

      <div class="features">
        <div class="feature"><span class="check">✓</span> 5 GSTIN validations (lifetime)</div>
        <div class="feature"><span class="check">✓</span> HSN code lookup</div>
        <div class="feature"><span class="check">✓</span> Tax rate calculator</div>
      </div>

      <label for="emailInput">Your email address</label>
      <input type="email" id="emailInput" placeholder="ca@yourfirm.com" autocomplete="email" />

      <button class="btn" id="submitBtn" onclick="register()">
        Get Free License &amp; Download
      </button>
      <div class="error" id="errMsg"></div>
    </div>

    <!-- Step 2: Success — show key + download -->
    <div id="successStep" class="success">
      <div class="icon">🎉</div>
      <h2>You're all set!</h2>
      <p>Your free license key has been created. Enter it in the extension after installing to activate your account.</p>

      <div class="key-box">
        <div class="key-label">Your License Key</div>
        <div class="key-value" id="keyDisplay"></div>
        <button class="copy-btn" onclick="copyKey()">Copy Key</button>
      </div>

      <a id="downloadLink" class="download-btn" href="#" target="_blank">
        ⬇ Download GSTCopilot Extension
      </a>
      <p class="note">Key also saved — bookmark this page or note it down.</p>
    </div>
  </div>

  <script>
    const DOWNLOAD_URL = 'https://web-builder-trio.replit.app/#download';

    async function register() {
      const email = document.getElementById('emailInput').value.trim();
      const btn = document.getElementById('submitBtn');
      const errMsg = document.getElementById('errMsg');

      if (!email || !email.includes('@')) {
        errMsg.textContent = 'Please enter a valid email address.';
        errMsg.style.display = 'block';
        return;
      }

      btn.disabled = true;
      btn.textContent = 'Creating your license...';
      errMsg.style.display = 'none';

      try {
        const res = await fetch('/api/auth/register-free', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });

        if (!res.ok) throw new Error('Server error');
        const data = await res.json();

        document.getElementById('keyDisplay').textContent = data.licenseKey;
        document.getElementById('downloadLink').href = DOWNLOAD_URL;
        document.getElementById('formStep').style.display = 'none';
        document.getElementById('successStep').style.display = 'block';

      } catch {
        errMsg.textContent = 'Something went wrong. Please try again.';
        errMsg.style.display = 'block';
        btn.disabled = false;
        btn.textContent = 'Get Free License & Download';
      }
    }

    function copyKey() {
      const key = document.getElementById('keyDisplay').textContent;
      navigator.clipboard.writeText(key).then(() => {
        const btn = document.querySelector('.copy-btn');
        btn.textContent = 'Copied!';
        setTimeout(() => btn.textContent = 'Copy Key', 2000);
      });
    }

    document.getElementById('emailInput').addEventListener('keydown', e => {
      if (e.key === 'Enter') register();
    });
  </script>
</body>
</html>`;
  res.setHeader("Content-Type", "text/html");
  res.send(html);
});

export default router;

