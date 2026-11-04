document.addEventListener('DOMContentLoaded', () => {

    /* -----------------------------------------
       1. INTERACTIVE CINEMATIC VIDEO PLAYER
       ----------------------------------------- */
    const videoOverlays = document.querySelectorAll('.video-poster-overlay');
    
    videoOverlays.forEach(overlay => {
        overlay.addEventListener('click', () => {
            const container = overlay.closest('.movie-player-ratio');
            const videoId = overlay.getAttribute('data-video-id');
            
            if (container && videoId) {
                // Fade out the overlay
                overlay.style.opacity = '0';
                
                // After fade animation, remove overlay and inject iframe
                setTimeout(() => {
                    overlay.style.display = 'none';
                    
                    const iframe = document.createElement('iframe');
                    iframe.setAttribute('src', `https://www.youtube.com/embed/${videoId}?autoplay=1&mute=0&rel=0&showinfo=0`);
                    iframe.setAttribute('frameborder', '0');
                    iframe.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture');
                    iframe.setAttribute('allowfullscreen', 'true');
                    iframe.classList.add('fade-in');
                    
                    container.appendChild(iframe);
                }, 500);
            }
        });
    });

    /* -----------------------------------------
       2. LIGHTBOX GALLERY
       ----------------------------------------- */
    const galleryItems = document.querySelectorAll('.gallery-item');
    const lightboxModal = document.createElement('div');
    lightboxModal.className = 'lightbox-modal';
    lightboxModal.innerHTML = `
        <button class="lightbox-close" aria-label="Chiudi"><i class="fa-solid fa-xmark"></i></button>
        <button class="lightbox-nav lightbox-prev" aria-label="Precedente"><i class="fa-solid fa-chevron-left"></i></button>
        <div class="lightbox-content">
            <img class="lightbox-img" src="" alt="Still di scena">
            <p class="lightbox-caption"></p>
        </div>
        <button class="lightbox-nav lightbox-next" aria-label="Successiva"><i class="fa-solid fa-chevron-right"></i></button>
    `;
    
    document.body.appendChild(lightboxModal);
    
    const lightboxImg = lightboxModal.querySelector('.lightbox-img');
    const lightboxCaption = lightboxModal.querySelector('.lightbox-caption');
    const closeBtn = lightboxModal.querySelector('.lightbox-close');
    const prevBtn = lightboxModal.querySelector('.lightbox-prev');
    const nextBtn = lightboxModal.querySelector('.lightbox-next');
    
    let currentGalleryImages = [];
    let currentImageIndex = 0;
    
    // Bind click events on gallery items
    galleryItems.forEach((item, index) => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            
            // Gather all images in this specific gallery
            const galleryGrid = item.closest('.gallery-grid');
            if (galleryGrid) {
                currentGalleryImages = Array.from(galleryGrid.querySelectorAll('.gallery-item')).map(gridItem => {
                    const img = gridItem.querySelector('img');
                    return {
                        src: img.getAttribute('src'),
                        alt: img.getAttribute('alt') || 'Immagine di scena'
                    };
                });
                
                // Find our starting index
                const clickedSrc = item.querySelector('img').getAttribute('src');
                currentImageIndex = currentGalleryImages.findIndex(imgObj => imgObj.src === clickedSrc);
            } else {
                // Fallback for single item
                const img = item.querySelector('img');
                currentGalleryImages = [{
                    src: img.getAttribute('src'),
                    alt: img.getAttribute('alt') || 'Immagine di scena'
                }];
                currentImageIndex = 0;
            }
            
            openLightbox();
        });
    });
    
    function openLightbox() {
        if (currentGalleryImages.length === 0) return;
        updateLightboxImage();
        lightboxModal.classList.add('is-active');
        document.body.style.overflow = 'hidden';
    }
    
    function updateLightboxImage() {
        const image = currentGalleryImages[currentImageIndex];
        lightboxImg.src = image.src;
        lightboxCaption.textContent = image.alt;
    }
    
    function closeLightbox() {
        lightboxModal.classList.remove('is-active');
        document.body.style.overflow = '';
    }
    
    function showNext() {
        if (currentGalleryImages.length === 0) return;
        currentImageIndex = (currentImageIndex + 1) % currentGalleryImages.length;
        updateLightboxImage();
    }
    
    function showPrev() {
        if (currentGalleryImages.length === 0) return;
        currentImageIndex = (currentImageIndex - 1 + currentGalleryImages.length) % currentGalleryImages.length;
        updateLightboxImage();
    }
    
    // Listeners
    closeBtn.addEventListener('click', closeLightbox);
    nextBtn.addEventListener('click', showNext);
    prevBtn.addEventListener('click', showPrev);
    
    // Close on overlay background click
    lightboxModal.addEventListener('click', (e) => {
        if (e.target === lightboxModal) {
            closeLightbox();
        }
    });
    
    // Keyboard navigation
    document.addEventListener('keydown', (e) => {
        if (!lightboxModal.classList.contains('is-active')) return;
        if (e.key === 'Escape') closeLightbox();
        if (e.key === 'ArrowRight') showNext();
        if (e.key === 'ArrowLeft') showPrev();
    });

    /* -----------------------------------------
       3. BEFORE/AFTER COLOR GRADING SLIDER
       ----------------------------------------- */
    const gradingSliders = document.querySelectorAll('.grading-slider-wrapper');
    
    gradingSliders.forEach(slider => {
        const overlay = slider.querySelector('.grading-overlay');
        const handle = slider.querySelector('.grading-slider-handle');
        let isDragging = false;
        
        function setPosition(xPos) {
            const rect = slider.getBoundingClientRect();
            let percentage = ((xPos - rect.left) / rect.width) * 100;
            
            // Clamp percentage between 0 and 100
            if (percentage < 0) percentage = 0;
            if (percentage > 100) percentage = 100;
            
            overlay.style.width = `${percentage}%`;
            handle.style.left = `${percentage}%`;
        }
        
        // Mouse Events
        slider.addEventListener('mousedown', (e) => {
            isDragging = true;
            setPosition(e.clientX);
        });
        
        window.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            setPosition(e.clientX);
        });
        
        window.addEventListener('mouseup', () => {
            isDragging = false;
        });
        
        // Touch Events (Mobile support)
        slider.addEventListener('touchstart', (e) => {
            isDragging = true;
            if (e.touches[0]) setPosition(e.touches[0].clientX);
        });
        
        window.addEventListener('touchmove', (e) => {
            if (!isDragging) return;
            if (e.touches[0]) setPosition(e.touches[0].clientX);
        });
        
        window.addEventListener('touchend', () => {
            isDragging = false;
        });
        
        // Handle window resizing to keep proportion
        window.addEventListener('resize', () => {
            // Re-apply current percentage
            const percentage = parseFloat(handle.style.left) || 50;
            overlay.style.width = `${percentage}%`;
            handle.style.left = `${percentage}%`;
        });
    });

    /* -----------------------------------------
       4. BACKSTAGE TABS NAVIGATION
       ----------------------------------------- */
    const tabBtns = document.querySelectorAll('.backstage-tab-btn');
    const panes = document.querySelectorAll('.backstage-pane');
    
    if (tabBtns.length > 0 && panes.length > 0) {
        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const targetId = btn.getAttribute('data-target');
                
                // Deactivate all buttons
                tabBtns.forEach(b => b.classList.remove('is-active'));
                // Activate clicked button
                btn.classList.add('is-active');
                
                // Hide all panes
                panes.forEach(pane => {
                    pane.classList.remove('is-active');
                });
                
                // Show selected pane with a short delay for transition
                const targetPane = document.getElementById(`backstage-${targetId}`);
                if (targetPane) {
                    targetPane.classList.add('is-active');
                    
                    // Trigger scroll event to recalculate any on-scroll reveal layouts if active
                    window.dispatchEvent(new Event('scroll'));
                    
                    // Also resize grading sliders inside this pane to ensure correct width calculations
                    const paneSliders = targetPane.querySelectorAll('.grading-slider-wrapper');
                    paneSliders.forEach(slider => {
                        const overlay = slider.querySelector('.grading-overlay');
                        const handle = slider.querySelector('.grading-slider-handle');
                        overlay.style.width = '50%';
                        handle.style.left = '50%';
                    });
                }
            });
        });
    }
});
