// Setup Intersection Observer for scroll animations
const observerOptions = {
  root: null,
  rootMargin: '0px',
  threshold: 0.1
};

const observer = new IntersectionObserver((entries, observer) => {
  entries.forEach(entry => {
      if (entry.isIntersecting) {
          entry.target.classList.add('active');
      }
  });
}, observerOptions);

document.querySelectorAll('.reveal-up').forEach(el => {
  observer.observe(el);
});

// Parallax effect for background orbs
document.addEventListener('mousemove', (e) => {
  const orb1 = document.querySelector('.orb-1');
  const orb2 = document.querySelector('.orb-2');
  
  if (!orb1 || !orb2) return;
  
  const x = e.clientX / window.innerWidth;
  const y = e.clientY / window.innerHeight;
  
  orb1.style.transform = `translate(${x * 50}px, ${y * 50}px)`;
  orb2.style.transform = `translate(${x * -40}px, ${y * -40}px)`;
});

// Sticky Navbar Background
const navbar = document.querySelector('.navbar');
window.addEventListener('scroll', () => {
  if (window.scrollY > 50) {
      navbar.classList.add('scrolled');
  } else {
      navbar.classList.remove('scrolled');
  }
});

// Active Link Highlighting
const sections = document.querySelectorAll('section[id]');
window.addEventListener('scroll', () => {
  const scrollY = window.pageYOffset;
  
  sections.forEach(current => {
      const sectionHeight = current.offsetHeight;
      const sectionTop = current.offsetTop - 100;
      const sectionId = current.getAttribute('id');
      
      const navLink = document.querySelector(`.nav-links a[href*=${sectionId}]`);
      if (navLink) {
          if (scrollY > sectionTop && scrollY <= sectionTop + sectionHeight) {
              navLink.classList.add('active');
          } else {
              navLink.classList.remove('active');
          }
      }
  });
});

// Mobile menu toggle
const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
const navLinks = document.querySelector('.nav-links');

if (mobileMenuBtn) {
  mobileMenuBtn.addEventListener('click', () => {
      if (navLinks.style.display === 'flex') {
          navLinks.style.display = 'none';
      } else {
          navLinks.style.display = 'flex';
          navLinks.style.flexDirection = 'column';
          navLinks.style.position = 'absolute';
          navLinks.style.top = 'var(--nav-height)';
          navLinks.style.left = '0';
          navLinks.style.width = '100%';
          navLinks.style.background = 'rgba(5, 5, 5, 0.95)';
          navLinks.style.padding = '2rem';
          navLinks.style.backdropFilter = 'blur(16px)';
          navLinks.style.borderBottom = '1px solid var(--glass-border)';
      }
  });
}

// Toast Notification System
function showToast(message, type = 'success') {
  const toastContainer = document.getElementById('toast-container');
  if (!toastContainer) return;
  
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  const icon = type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle';
  
  toast.innerHTML = `
    <i class="fas ${icon} toast-icon"></i>
    <span>${message}</span>
  `;
  
  toastContainer.appendChild(toast);
  
  // Trigger reflow to ensure animation plays
  toast.offsetHeight;
  toast.classList.add('show');
  
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => {
      toast.remove();
    }, 400);
  }, 3000);
}

// Contact Form Validation and Submission
const contactForm = document.getElementById('contactForm');
if (contactForm) {
  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const message = document.getElementById('message').value.trim();
    
    // Simple email validation regex
    const emailRegex = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;
    
    if (!name || !email || !message) {
      showToast('Please fill in all required fields.', 'error');
      return;
    }
    
    if (!emailRegex.test(email)) {
      showToast('Please enter a valid email address.', 'error');
      return;
    }
    
    const submitBtn = contactForm.querySelector('button[type="submit"]');
    const originalBtnText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
    submitBtn.disabled = true;
    
    try {
      // Assuming the backend is running on the same domain but /api/contact, or localhost:3000
      // If no backend is provided yet, we simulate or use standard fetch
      const response = await fetch('http://13.62.104.25:3000/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ name, email, message })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        showToast('Message sent successfully!');
        contactForm.reset();
      } else {
        showToast(data.error || 'Failed to send message. Please try again.', 'error');
      }
    } catch (error) {
      console.error('Error submitting form:', error);
      showToast('Network error. Is the backend running?', 'error');
    } finally {
      submitBtn.innerHTML = originalBtnText;
      submitBtn.disabled = false;
    }
  });
}
