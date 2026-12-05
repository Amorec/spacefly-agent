<script setup lang="ts">
// Claudia 2025-12-05: Página de contacto con los datos legales del negocio.
// Requisito habitual de Duffel para aprobar el modo live.
useHead({ title: 'Contacto — Spacefly' })
</script>

<template>
  <div class="mx-auto max-w-3xl px-4 py-10">
    <h1 class="text-3xl font-bold text-slate-100">Contacto</h1>
    <p class="mt-3 text-slate-400">
      ¿Tienes dudas sobre una reserva o quieres hablar con nosotros? Escríbenos y te respondemos lo
      antes posible.
    </p>

    <section class="mt-8 space-y-3 text-slate-300">
      <h2 class="text-lg font-semibold text-slate-100">Datos del prestador</h2>
      <ul class="space-y-1.5">
        <li><span class="text-slate-500">Marca:</span> Spacefly</li>
        <li><span class="text-slate-500">Empresa:</span> Solhei Solutions (eenmanszaak)</li>
        <li><span class="text-slate-500">KVK-nummer:</span> 42121863</li>
        <li><span class="text-slate-500">BTW (VAT):</span> NL221019224B03</li>
        <li><span class="text-slate-500">Dirección:</span> Limbrichthoek 27, 3077 EM Rotterdam, Países Bajos</li>
        <li>
          <span class="text-slate-500">Email:</span>
          <a class="text-sky-400 hover:underline" href="mailto:contact@solheisolutions.com">contact@solheisolutions.com</a>
        </li>
        <li>
          <span class="text-slate-500">Web:</span>
          <a class="text-sky-400 hover:underline" href="https://spacefly.io">https://spacefly.io</a>
        </li>
        <li>
          <span class="text-slate-500">Empresa web:</span>
          <a class="text-sky-400 hover:underline" href="https://www.solheisolutions.com">
            www.solheisolutions.com
          </a>
        </li>
      </ul>
    </section>

    <section class="mt-8 space-y-3 text-slate-300">
      <h2 class="text-lg font-semibold text-slate-100">Atención al cliente</h2>
      <p>
        Respondemos por email de lunes a viernes. Si tu consulta es sobre un billete ya emitido,
        indícanos la referencia de reserva de la aerolínea para atenderte más rápido.
      </p>
    </section>
  </div>
</template>
