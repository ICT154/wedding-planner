<script lang="ts">
  import InvitationExperience from "$lib/components/invitation/InvitationExperience.svelte";
  import { formatEventDateFullId } from "$lib/components/invitation/themes";

  let { data } = $props();

  const coupleTitle = $derived(
    `${data.wedding?.groomName || "Mempelai Pria"} & ${data.wedding?.brideName || "Mempelai Wanita"}`,
  );

  const ogDescription = $derived.by(() => {
    const recipient = data.personal?.group?.name || data.recipientName;
    const datePart = data.wedding?.weddingDate
      ? formatEventDateFullId(data.wedding.weddingDate)
      : "";
    const prefix = recipient ? `Kepada Yth. ${recipient}. ` : "";
    return `${prefix}Dengan penuh rasa syukur kami mengundang Anda pada hari bahagia ${coupleTitle}${datePart ? `, ${datePart}` : ""}.`;
  });

  const ogImage = $derived.by(() => {
    const raw = data.invitation?.coverPhotoUrl || data.invitation?.heroPhotoUrl;
    if (!raw) return "";
    if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
    return `${data.origin}${raw}`;
  });
</script>

<svelte:head>
  <title>Undangan Pernikahan {coupleTitle}</title>
  <meta name="description" content={ogDescription} />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="Undangan Pernikahan {coupleTitle}" />
  <meta property="og:description" content={ogDescription} />
  <meta property="og:url" content={data.canonicalUrl} />
  {#if ogImage}
    <meta property="og:image" content={ogImage} />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:image" content={ogImage} />
  {:else}
    <meta name="twitter:card" content="summary" />
  {/if}
</svelte:head>

<InvitationExperience
  wedding={data.wedding}
  invitation={data.invitation}
  recipientName={data.recipientName}
  personal={data.personal}
  initialWishes={data.wishes}
  totalWishes={data.totalWishes}
  isPreview={data.isPreview}
/>
