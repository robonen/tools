<script setup lang="ts">
definePageMeta({
  layout: 'landing',
});

useHead({
  title: '@robonen/tools — Composable Vue 3, Vapor & TypeScript Primitives',
});
</script>

<template>
  <div>
    <LandingHero />
    <LandingWhatsInside />
    <LandingInAction />
    <LandingAiSection />
    <LandingEcosystem />
  </div>
</template>
