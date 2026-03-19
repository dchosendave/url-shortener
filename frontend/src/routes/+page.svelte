<script lang="ts">
    import { Button } from "$lib/components/ui/button";
    import { Input } from "$lib/components/ui/input";
    import * as Card from "$lib/components/ui/card";
    import type { UrlEntry } from "../types/url-entry";
    import type { PaginatedResponse } from "../types/paginated-response";

    let originalUrl = $state("");
    let shortUrl = $state("");
    let isLoading = $state(false);
    let error = $state("");
    let copied = $state(false);
    let urls = $state<UrlEntry[]>([]);
    let currentPage = $state(1);
    let totalPages = $state(1);
    let total = $state(0);
    const limit = 5;

    async function handleShorten() {
        if (!originalUrl) {
            error = "Please enter a URL.";
            return;
        }

        isLoading = true;
        error = "";
        shortUrl = "";

        try {
            const response = await fetch("http://localhost:3000/shorten", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ originalUrl }),
            });

            const data = await response.json();

            if (!response.ok) {
                error =
                    data.error ||
                    "Failed to shorten URL. Something went wrong.";
                return;
            }

            shortUrl = data.shortUrl;
            originalUrl = "";
            await getUrls();
        } catch (err) {
            error = "Failed to shorten URL. Please try again.";
        } finally {
            isLoading = false;
        }
    }

    async function getUrls(page: number = 1) {
        try {
            const response = await fetch(
                `http://localhost:3000/urls?page=${page}&limit=${limit}`,
            );
            const json: PaginatedResponse = await response.json();
            urls = json.data;
            currentPage = json.meta.page;
            totalPages = json.meta.totalPages;
            total = json.meta.total;
        } catch (err) {
            console.error("Failed to fetch URLs:", err);
        }
    }

    async function handleDelete(code: string) {
        try {
            await fetch(`http://localhost:3000/urls/${code}`, {
                method: "DELETE",
            });
            await getUrls(1);
        } catch (err) {
            console.error("Failed to delete URL:", err);
        }
    }

    async function handleCopy() {
        await navigator.clipboard.writeText(shortUrl);
        copied = true;
        setTimeout(() => (copied = false), 2000);
    }

    getUrls();
</script>

<main class="min-h-screen bg-background p-8">
    <div class="max-w-3xl mx-auto flex flex-col gap-8">
        <Card.Root>
            <Card.Header>
                <Card.Title class="text-2xl">URL Shortener</Card.Title>
                <Card.Description
                    >Paste a long URL and get a short one back</Card.Description
                >
            </Card.Header>

            <Card.Content class="flex flex-col gap-4">
                <div class="flex gap-2">
                    <Input
                        type="url"
                        placeholder="https://example.com/very/long/url"
                        bind:value={originalUrl}
                        onkeydown={(e) => e.key === "Enter" && handleShorten()}
                    />
                    <Button onclick={handleShorten} disabled={isLoading}>
                        {isLoading ? "Shortening..." : "Shorten"}
                    </Button>
                </div>

                {#if error}
                    <p class="text-sm text-destructive">{error}</p>
                {/if}

                {#if shortUrl}
                    <div class="flex gap-2">
                        <Input value={shortUrl} readonly />
                        <Button variant="outline" onclick={handleCopy}>
                            {copied ? "Copied!" : "Copy"}
                        </Button>
                    </div>
                {/if}
            </Card.Content>
        </Card.Root>

        <Card.Root>
            <Card.Header>
                <Card.Title>All URLs</Card.Title>
                <Card.Description>{total} total URLs shortened</Card.Description
                >
            </Card.Header>
            <Card.Content class="flex flex-col gap-4">
                {#if urls.length === 0}
                    <p class="text-sm text-muted-foreground">
                        No URLs found yet.
                    </p>
                {:else}
                    <div class="flex flex-col gap-3">
                        {#each urls as url}
                            <div
                                class="flex items-center justify-between border rounded-lg p-3 gap-4"
                            >
                                <div
                                    class="flex flex-col gap-1 overflow-hidden"
                                >
                                    <a
                                        href={`http://localhost:3000/${url.short_code}`}
                                        target="_blank"
                                        class="text-sm font-medium text-blue-500 hover:underline"
                                    >
                                        localhost:3000/{url.short_code}
                                    </a>
                                    <p
                                        class="text-xs text-muted-foreground truncate"
                                    >
                                        {url.original_url}
                                    </p>
                                    <p class="text-xs text-muted-foreground">
                                        {url.click_count} clicks · {new Date(
                                            url.created_at,
                                        ).toLocaleDateString()}
                                    </p>
                                </div>
                                <Button
                                    variant="destructive"
                                    size="sm"
                                    onclick={() => handleDelete(url.short_code)}
                                >
                                    Delete
                                </Button>
                            </div>
                        {/each}
                    </div>

                    <div class="flex items-center justify-between pt-2">
                        <p class="text-sm text-muted-foreground">
                            Page {currentPage} of {totalPages}
                        </p>
                        <div class="flex gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={currentPage === 1}
                                onclick={() => getUrls(currentPage - 1)}
                            >
                                Previous
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={currentPage === totalPages}
                                onclick={() => getUrls(currentPage + 1)}
                            >
                                Next
                            </Button>
                        </div>
                    </div>
                {/if}
            </Card.Content>
        </Card.Root>
    </div>
</main>
