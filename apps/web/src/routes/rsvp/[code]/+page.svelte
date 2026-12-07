<script lang="ts">
  import InvitationExperience from "$lib/components/invitation/InvitationExperience.svelte";
  import { formatEventDateFullId } from "$lib/components/invitation/themes";

  let { data } = $props();

  const inv = $derived(data.invitationData);
  const coupleTitle = $derived(
    `${inv?.wedding?.groomName || "Mempelai Pria"} & ${inv?.wedding?.brideName || "Mempelai Wanita"}`,
  );

  const personalContext = $derived({
    code: data.code,
    group: {
      name: inv?.group?.name || "Tamu Undangan",
      notes: inv?.group?.notes ?? null,
    },
    guests: inv?.guests ?? [],
    rsvp: inv?.rsvp ?? { status: "pending", attendeesCount: 1 },
    qrToken: inv?.qrToken ?? null,
  });

  const fallbackOnlineInvitation = $derived(
    inv?.onlineInvitation ?? {
      id: "default",
      weddingId: "",
      slug: "",
      isPublished: true,
      theme: "botanical_ivory" as const,
      coverPhotoUrl: null,
      heroPhotoUrl: null,
      musicUrl: null,
      musicTitle: null,
      openingGreeting: "Assalamu'alaikum Warahmatullahi Wabarakatuh",
      quoteText: null,
      quoteSource: null,
      groomFullName: inv?.wedding?.groomName ?? null,
      groomParents: null,
      groomPhotoUrl: null,
      groomInstagram: null,
      brideFullName: inv?.wedding?.brideName ?? null,
      brideParents: null,
      bridePhotoUrl: null,
      brideInstagram: null,
      events: [],
      loveStory: [],
      gallery: [],
      showGiftSection: false,
      giftAccounts: [],
      giftAddress: null,
      giftRecipient: null,
      dressCode: null,
      closingNote: null,
      viewCount: 0,
    },
  );

  const description = $derived(
    `Kepada Yth. ${personalContext.group.name}. Anda diundang menghadiri pernikahan ${coupleTitle}${
      inv?.wedding?.weddingDate ? ` pada ${formatEventDateFullId(inv.wedding.weddingDate)}` : ""
    }.`,
  );
</script>

<svelte:head>
  <title>Undangan Pernikahan {coupleTitle}</title>
  <meta name="description" content={description} />
  <meta property="og:title" content="Undangan Pernikahan {coupleTitle}" />
  <meta property="og:description" content={description} />
</svelte:head>

<InvitationExperience
  wedding={inv?.wedding ?? {}}
  invitation={fallbackOnlineInvitation}
  recipientName={personalContext.group.name}
  personal={personalContext}
  initialWishes={inv?.wishes ?? []}
  totalWishes={inv?.totalWishes ?? 0}
/>
