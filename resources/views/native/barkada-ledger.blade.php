@if ($dashboardUrl)
    <native:column class="flex-1 w-full bg-theme-surface">
        <native:row class="w-full items-center justify-between gap-3 px-4 py-2">
            <native:text class="flex-1 text-base font-semibold text-theme-on-surface">Barkada Ledger</native:text>
            <native:button variant="ghost" @press="reloadDashboard">Reload dashboard</native:button>
        </native:row>
        <native:webview :src="$dashboardUrl" javascript dom-storage class="flex-1 w-full" />
    </native:column>
@else
    <native:column class="flex-1 w-full items-center justify-center gap-3 bg-theme-surface px-6">
        <native:text class="text-center text-2xl font-bold text-theme-on-surface">Barkada Ledger</native:text>
        <native:text class="text-center text-base text-theme-on-surface-variant">This build needs the HTTPS address of your Barkada Ledger server.</native:text>
    </native:column>
@endif
