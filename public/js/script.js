(() => {
    'use strict'

    // Fetch all the forms we want to apply custom Bootstrap validation styles to
    const forms = document.querySelectorAll('.needs-validation')

    // Loop over them and prevent submission / double-submission
    Array.from(forms).forEach(form => {
        form.addEventListener('submit', event => {
            if (!form.checkValidity()) {
                event.preventDefault()
                event.stopPropagation()
            } else {
                if (form.dataset.submitted === 'true') {
                    event.preventDefault()
                    event.stopPropagation()
                    return
                }
                form.dataset.submitted = 'true'
                const submitBtn = form.querySelector('button[type="submit"], input[type="submit"], button:not([type])')
                if (submitBtn) {
                    submitBtn.style.pointerEvents = 'none'
                    submitBtn.classList.add('disabled')
                    setTimeout(() => {
                        submitBtn.disabled = true
                    }, 0)
                }
            }

            form.classList.add('was-validated')
        }, false)
    })

    window.addEventListener('pageshow', (event) => {
        if (event.persisted) {
            Array.from(forms).forEach(form => {
                delete form.dataset.submitted
                const submitBtn = form.querySelector('button[type="submit"], input[type="submit"], button:not([type])')
                if (submitBtn) {
                    submitBtn.style.pointerEvents = 'auto'
                    submitBtn.classList.remove('disabled')
                    submitBtn.disabled = false
                }
            })
        }
    })
})()