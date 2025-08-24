document.addEventListener('DOMContentLoaded', function() {
    // File upload drag and drop
    const uploadArea = document.querySelector('.upload-area');
    const fileInput = document.querySelector('#resume');

    if (uploadArea && fileInput) {
        uploadArea.addEventListener('click', () => fileInput.click());
        
        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.classList.add('border-primary');
        });
        
        uploadArea.addEventListener('dragleave', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('border-primary');
        });
        
        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('border-primary');
            
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                fileInput.files = files;
                updateFileLabel(files[0]);
            }
        });
        
        fileInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                updateFileLabel(e.target.files[0]);
            }
        });
    }

    // Progress bars animation
    const progressBars = document.querySelectorAll('.progress-bar');
    progressBars.forEach(bar => {
        const targetWidth = bar.getAttribute('data-width');
        if (targetWidth !== null) {
            requestAnimationFrame(() => {
                bar.style.transition = 'width 1.2s ease-in-out';
                bar.style.width = `${targetWidth}%`;
            });
        }
    });

    // Auto-dismiss alerts
    const alerts = document.querySelectorAll('.alert');
    alerts.forEach(alert => {
        if (!alert.querySelector('.btn-close')) {
            setTimeout(() => {
                alert.style.opacity = '0';
                setTimeout(() => alert.remove(), 300);
            }, 5000);
        }
    });

    // Form validation
    const forms = document.querySelectorAll('form');
    forms.forEach(form => {
        form.addEventListener('submit', function(e) {
            const button = form.querySelector('button[type="submit"]');
            if (button) {
                button.disabled = true;
                button.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Processing...';
                
                setTimeout(() => {
                    if (!form.checkValidity()) {
                        button.disabled = false;
                        button.innerHTML = button.getAttribute('data-original-text') || 'Submit';
                    }
                }, 100);
            }
        });
    });
});

function updateFileLabel(file) {
    const uploadArea = document.querySelector('.upload-area');
    if (uploadArea) {
        uploadArea.innerHTML = `
            <i class="fas fa-file-alt fa-3x text-success mb-3"></i>
            <h5 class="text-success">File Selected: ${file.name}</h5>
            <p class="text-muted mb-0">Size: ${(file.size / 1024 / 1024).toFixed(2)} MB</p>
        `;
    }
}

// Utility functions
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function getStatusColor(status) {
    switch(status) {
        case 'Applied': return 'primary';
        case 'Interview': return 'info';
        case 'Offer': return 'success';
        case 'Rejected': return 'danger';
        default: return 'secondary';
    }
}