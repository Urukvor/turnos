(function () {

    const vistas = ['view_976', 'view_974'];

    let turnosAnteriores = new Set();
    let primeraCarga = true;

    function separarTurnos() {

        vistas.forEach(function (vista) {

            const filas = $('#' + vista + ' table.kn-table tbody tr');

            if (!filas.length) return;

            const turnosActuales = new Set();

            filas.each(function () {

                const fila = $(this);
                const celda = fila.find('td').first();

                let texto;

                //recuperaTextoSiYaEstabaSeparado
                if (celda.hasClass('turno-separado')) {
                    texto =
                        celda.find('.numero-turno').text().trim() +
                        ' - ' +
                        celda.find('.descripcion-turno').text().trim();
                } else {
                    texto = celda.text().trim();
                }

                const partes = texto.match(/^([A-Z0-9]+)\s*-\s*(.+)$/i);

                if (!partes) return;

                //separaNúmeroYDescripciónVeryImportant
                if (!celda.hasClass('turno-separado')) {

                    const numero = $('<div>')
                        .addClass('numero-turno')
                        .text(partes[1]);

                    const descripcion = $('<div>')
                        .addClass('descripcion-turno')
                        .text(partes[2]);

                    celda.empty().append(numero, descripcion);
                    celda.addClass('turno-separado');
                }

                //animaciónParaview_976
                if (vista === 'view_976') {

                    turnosActuales.add(texto);

                    const esNuevo = !primeraCarga &&
                                    !turnosAnteriores.has(texto);

                    if (esNuevo) {
                        fila.addClass('turno-nuevo');
                    }
                }

            });

            // Guardar los turnos anteriores de view_976
            if (vista === 'view_976' && turnosActuales.size > 0) {
                turnosAnteriores = turnosActuales;
                primeraCarga = false;
            }

        });
    }

    separarTurnos();

    $(document).on('knack-view-render.any', function () {
        separarTurnos();
    });

})();

//colorBannerParaTurnos(fondo detrás de la imágen de ccl sólo cambia en la página de turnos)

$(document).off('knack-view-render.view_976.bannerTurnos');

$(document).on('knack-view-render.view_976.bannerTurnos', function () {

    const encabezado = document.querySelector("#kn-app-header");

    if (encabezado) {
        encabezado.classList.add("banner-turnos");
        console.log("Color activado");
    }

});

//SCROOLL AMBAS TABLAS####################################################################974
(function () {

    const selector = '#view_974 .kn-table-wrapper';

    //configDelScroll
    const duracionBajada = 15000;
    const duracionSubida = 15000;
    const pausa = 4000;

    let contenedor = null;
    let temporizador = null;
    let respaldoRender = null;
    let observador = null;

    let detenido = false;
    let esperandoRender = false;
    let direccion = 1;
    let posicionGuardada = 0;
    let inicioPausa = null;

    //programaContinuación
    function programarContinuacion() {

        if (temporizador) {
            clearTimeout(temporizador);
        }

        const transcurrido = inicioPausa === null
            ? 0
            : performance.now() - inicioPausa;

        const restante = Math.max(0, pausa - transcurrido);

        temporizador = setTimeout(function () {

            temporizador = null;
            inicioPausa = null;

            direccion *= -1;
            iniciar();

        }, restante);
    }

    //iniciaRecorrido
    function iniciar() {

        if (detenido || esperandoRender) return;

        contenedor = $(selector);

        if (!contenedor.length) return;

        const elemento = contenedor[0];

        const maximo = elemento.scrollHeight -
                       elemento.clientHeight;

        //refrescaSiNoHayDesplasamiento
        if (maximo <= 1) {

            inicioPausa = performance.now();
            refrescarTabla();

            return;
        }

        const destino = direccion === 1 ? maximo : 0;

        const distancia = Math.abs(destino - elemento.scrollTop);

        if (distancia <= 1) {

            inicioPausa = performance.now();
            refrescarTabla();

            return;
        }

        const duracionBase = direccion === 1
            ? duracionBajada
            : duracionSubida;

        const duracion = Math.max(
            250,
            duracionBase * (distancia / maximo)
        );

        contenedor.stop(true, false).animate(
            { scrollTop: destino },
            duracion,
            'linear',
            function () {

                if (detenido || esperandoRender) return;

                inicioPausa = performance.now();

                refrescarTabla();

            }
        );
    }

    //recuperaPosición
    function reanudar() {

        if (!esperandoRender) return;

        contenedor = $(selector);

        if (!contenedor.length) return;

        const elemento = contenedor[0];

        const maximo = elemento.scrollHeight -
                       elemento.clientHeight;

        elemento.scrollTop = Math.min(
            posicionGuardada,
            maximo
        );

        esperandoRender = false;

        if (observador) {
            observador.disconnect();
            observador = null;
        }

        if (respaldoRender) {
            clearTimeout(respaldoRender);
            respaldoRender = null;
        }

        programarContinuacion();
    }

    //cambios?
    function observarTabla() {

        const vista = document.querySelector('#view_974');

        if (!vista) return;

        if (observador) {
            observador.disconnect();
        }

        observador = new MutationObserver(function (mutaciones) {

            const cambioRegistros = mutaciones.some(function (mutacion) {

                const objetivo = mutacion.target.nodeType === 1
                    ? mutacion.target
                    : mutacion.target.parentElement;

                if (objetivo && objetivo.closest('tbody')) {
                    return true;
                }

                const nodos = [
                    ...mutacion.addedNodes,
                    ...mutacion.removedNodes
                ];

                return nodos.some(function (nodo) {

                    if (nodo.nodeType !== 1) return false;

                    return nodo.matches('tbody, tr, .kn-table-wrapper') ||
                           !!nodo.querySelector('tbody, tr');

                });

            });

            if (cambioRegistros) {
                reanudar();
            }

        });

        observador.observe(vista, {
            childList: true,
            subtree: true
        });
    }

    //render
    $(document).on(
        'knack-view-render.view_974',
        function () {

            requestAnimationFrame(function () {
                requestAnimationFrame(reanudar);
            });

        }
    );

    //refreshAlaTabla974
    function refrescarTabla() {

        const vista = Knack.views['view_974'];

        if (!vista || esperandoRender) {
            programarContinuacion();
            return;
        }

        contenedor = $(selector);

        if (!contenedor.length) {
            programarContinuacion();
            return;
        }

        posicionGuardada = contenedor[0].scrollTop;

        esperandoRender = true;

        observarTabla();

        try {

            vista.model.fetch();

        } catch (error) {

            console.log('Error al refrescar view_974:', error);

            esperandoRender = false;

            if (observador) {
                observador.disconnect();
                observador = null;
            }

            programarContinuacion();

            return;
        }

        respaldoRender = setTimeout(function () {

            if (esperandoRender) {
                reanudar();
            }

        }, 2500);
    }

    //inicio
    function esperarTabla() {

    if ($(selector).length) {
        iniciar();
    } else {
        setTimeout(esperarTabla, 500);
    }

}

setTimeout(esperarTabla, 1000);

})();

//VIEW_97666666666666666666666666666666666666666666666666666666666666666666666666
(function () {

    const selector = '#view_976 .kn-table-wrapper';

    //configScroll
    const duracionBajada = 15000;
    const duracionSubida = 15000;
    const pausa = 4000;

    let contenedor = null;
    let temporizador = null;
    let respaldoRender = null;
    let observador = null;

    let detenido = false;
    let esperandoRender = false;
    let direccion = 1;
    let posicionGuardada = 0;
    let inicioPausa = null;

    // PROGRAMAR CONTINUACIÓN
    function programarContinuacion() {

        if (temporizador) {
            clearTimeout(temporizador);
        }

        const transcurrido = inicioPausa === null
            ? 0
            : performance.now() - inicioPausa;

        const restante = Math.max(0, pausa - transcurrido);

        temporizador = setTimeout(function () {

            temporizador = null;
            inicioPausa = null;

            direccion *= -1;
            iniciar();

        }, restante);
    }

    // INICIAR RECORRIDO
    function iniciar() {

        if (detenido || esperandoRender) return;

        contenedor = $(selector);

        if (!contenedor.length) return;

        const elemento = contenedor[0];

        const maximo = elemento.scrollHeight -
                       elemento.clientHeight;

        // SI NO HAY DESPLAZAMIENTO, REFRESCAR
        if (maximo <= 1) {

            inicioPausa = performance.now();
            refrescarTabla();

            return;
        }

        const destino = direccion === 1 ? maximo : 0;

        const distancia = Math.abs(destino - elemento.scrollTop);

        if (distancia <= 1) {

            inicioPausa = performance.now();
            refrescarTabla();

            return;
        }

        const duracionBase = direccion === 1
            ? duracionBajada
            : duracionSubida;

        const duracion = Math.max(
            250,
            duracionBase * (distancia / maximo)
        );

        contenedor.stop(true, false).animate(
            { scrollTop: destino },
            duracion,
            'linear',
            function () {

                if (detenido || esperandoRender) return;

                inicioPausa = performance.now();

                refrescarTabla();

            }
        );
    }

    // RECUPERAR POSICIÓN
    function reanudar() {

        if (!esperandoRender) return;

        contenedor = $(selector);

        if (!contenedor.length) return;

        const elemento = contenedor[0];

        const maximo = elemento.scrollHeight -
                       elemento.clientHeight;

        elemento.scrollTop = Math.min(
            posicionGuardada,
            maximo
        );

        esperandoRender = false;

        if (observador) {
            observador.disconnect();
            observador = null;
        }

        if (respaldoRender) {
            clearTimeout(respaldoRender);
            respaldoRender = null;
        }

        programarContinuacion();
    }

    // OBSERVAR CAMBIOS
    function observarTabla() {

        const vista = document.querySelector('#view_976');

        if (!vista) return;

        if (observador) {
            observador.disconnect();
        }

        observador = new MutationObserver(function (mutaciones) {

            const cambioRegistros = mutaciones.some(function (mutacion) {

                const objetivo = mutacion.target.nodeType === 1
                    ? mutacion.target
                    : mutacion.target.parentElement;

                if (objetivo && objetivo.closest('tbody')) {
                    return true;
                }

                const nodos = [
                    ...mutacion.addedNodes,
                    ...mutacion.removedNodes
                ];

                return nodos.some(function (nodo) {

                    if (nodo.nodeType !== 1) return false;

                    return nodo.matches('tbody, tr, .kn-table-wrapper') ||
                           !!nodo.querySelector('tbody, tr');

                });

            });

            if (cambioRegistros) {
                reanudar();
            }

        });

        observador.observe(vista, {
            childList: true,
            subtree: true
        });
    }

    // EVENTO DE RENDERIZADO
    $(document).on(
        'knack-view-render.view_976',
        function () {

            requestAnimationFrame(function () {
                requestAnimationFrame(reanudar);
            });

        }
    );

    // REFRESCAR TABLA
    function refrescarTabla() {

        const vista = Knack.views['view_976'];

        if (!vista || esperandoRender) {
            programarContinuacion();
            return;
        }

        contenedor = $(selector);

        if (!contenedor.length) {
            programarContinuacion();
            return;
        }

        posicionGuardada = contenedor[0].scrollTop;

        esperandoRender = true;

        observarTabla();

        try {

            vista.model.fetch();

        } catch (error) {

            console.log('Error al refrescar view_976:', error);

            esperandoRender = false;

            if (observador) {
                observador.disconnect();
                observador = null;
            }

            programarContinuacion();

            return;
        }

        respaldoRender = setTimeout(function () {

            if (esperandoRender) {
                reanudar();
            }

        }, 2500);
    }

    // INICIO
    function esperarTabla() {

    if ($(selector).length) {
        iniciar();
    } else {
        setTimeout(esperarTabla, 500);
    }

}

setTimeout(esperarTabla, 1000);

})();

//SONIDODEVOZYTODOESO
(function () {

    //sonidoDeCampanaDesdeGithub
    const VIEW_ID = 'view_976';
    const SOUND_URL = 'https://github.com/Urukvor/sonido/raw/7fc3de08a3d87d0c2fc139b04656fc34af9ba221/campana.mp3';
    // =================================

    //historial
    window.monitorPreviousRecords = window.monitorPreviousRecords || {};

    //vozDalia
    let vozDalia = null;
    let vozInicializada = false;

    function cargarVoz() {

        const voces = speechSynthesis.getVoices();

        vozDalia = voces.find(v =>
            v.name.includes('Dalia') &&
            v.lang === 'es-MX'
        );

        if (vozDalia) {
            vozInicializada = true;
            console.log('Voz Dalia lista:', vozDalia.name);
        }
    }

    //cargaVoz
    cargarVoz();

    speechSynthesis.addEventListener('voiceschanged', cargarVoz);

    // Inicializar voz con una frase de prueba silenciosa
    function inicializarVoz() {

        if (vozInicializada || !vozDalia) return;

        const prueba = new SpeechSynthesisUtterance(' ');
        prueba.voice = vozDalia;
        prueba.lang = 'es-MX';

        speechSynthesis.speak(prueba);

        vozInicializada = true;
    }

    //anunciaTurno
    function anunciarTurno(registro) {

        if (!vozDalia) {
            cargarVoz();
        }

        if (!vozDalia) {
            console.warn('Voz Dalia todavía no disponible.');
            return;
        }

        const texto = registro.field_824 || '';

        const mensaje = 'Turno ' + texto
            .replace(/^([A-Z])(\d+)/, '$1 $2')
            .replace(/asesora\s+(\d+)/i, 'asesora $1')
            .replace(/asesor\s+(\d+)/i, 'asesor $1');

        const anuncio = new SpeechSynthesisUtterance(mensaje);

        anuncio.voice = vozDalia;
        anuncio.lang = 'es-MX';
        anuncio.rate = 0.95;
        anuncio.pitch = 1;

        setTimeout(function () {
            speechSynthesis.speak(anuncio);
        }, 500);
    }

    // Evitar duplicar el evento
    $(document).off(`knack-view-render.${VIEW_ID}.turnSoundMonitor`);

    // Monitorear turnos
    $(document).on(`knack-view-render.${VIEW_ID}.turnSoundMonitor`,
        function (event, view, records) {

            if (!Array.isArray(records)) return;

            // Primera carga: guardar IDs sin anunciar
            if (!window.monitorPreviousRecords[VIEW_ID]) {
                window.monitorPreviousRecords[VIEW_ID] =
                    records.map(r => r.id);
                return;
            }

            const oldRecords = window.monitorPreviousRecords[VIEW_ID];

            const newRecords = records.filter(r =>
                !oldRecords.includes(r.id)
            );

            if (newRecords.length > 0) {

                // Reproducir sonido original
                const audio = new Audio(SOUND_URL);

                // Evitar anunciar dos veces
                let anuncioIniciado = false;

                function iniciarAnuncio() {

                    if (anuncioIniciado) return;

                    anuncioIniciado = true;
                    anunciarTurno(newRecords[0]);
                }

                // Anunciar cuando termine la campana
                audio.addEventListener('ended', iniciarAnuncio);

                // Si ocurre un error de audio, anunciar de todas formas
                audio.play().catch(error => {
                    console.warn('No se pudo reproducir el sonido:', error);
                    iniciarAnuncio();
                });

                // Mostrar mensaje original
                /*const message = $('<div>')
                    .text('¡PASE POR FAVOR!')
                    .css({
                        position: 'fixed',
                        top: '20%',
                        left: '50%',
                        transform: 'translate(-50%, -50%)',
                        background: '#28a745',
                        color: 'white',
                        padding: '25px 50px',
                        borderRadius: '15px',
                        fontSize: '24px',
                        fontWeight: 'bold',
                        boxShadow: '0 4px 10px rgba(0,0,0,0.3)',
                        zIndex: 9999,
                        opacity: 0,
                        textAlign: 'center',
                        transition: 'opacity 0.5s'
                    })
                    .appendTo('body')
                    .animate({ opacity: 1 }, 500, function () {

                        setTimeout(() => {
                            $(this).fadeOut(500, function () {
                                $(this).remove();
                            });
                        }, 3000);

                    });*/
            }

            // Actualizar historial
            window.monitorPreviousRecords[VIEW_ID] =
                records.map(r => r.id);

        });

})();
