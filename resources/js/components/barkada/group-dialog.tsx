import { Form } from '@inertiajs/react';
import { Plus, ScanLine, Ticket } from 'lucide-react';
import { useRef, useState } from 'react';
import { InviteScanner } from '@/components/barkada/invite-scanner';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { join, store } from '@/routes/barkadas';

export function GroupDialog({
    mode,
    triggerClassName,
    initialInviteCode = '',
}: {
    mode: 'create' | 'join';
    triggerClassName?: string;
    initialInviteCode?: string;
}) {
    const creating = mode === 'create';
    const title = creating ? 'Create a Barkada' : 'Join a Barkada';
    const field = creating ? 'name' : 'invite_code';
    const [inviteCode, setInviteCode] = useState(initialInviteCode);
    const [scanning, setScanning] = useState(false);
    const submitButton = useRef<HTMLButtonElement>(null);

    return (
        <Dialog
            defaultOpen={!creating && Boolean(initialInviteCode)}
            onOpenChange={(open) => {
                if (!open) {
                    setScanning(false);
                }
            }}
        >
            <DialogTrigger asChild>
                <Button
                    size="lg"
                    variant={creating ? 'default' : 'outline'}
                    className={triggerClassName}
                >
                    {creating ? <Plus /> : <Ticket />}
                    {creating ? 'New Barkada' : 'Join a Barkada'}
                </Button>
            </DialogTrigger>
            <DialogContent
                className="max-h-[calc(100dvh-2rem)] overflow-y-auto"
                onOpenAutoFocus={(event) => {
                    if (initialInviteCode && submitButton.current) {
                        event.preventDefault();
                        submitButton.current.focus();
                    }
                }}
            >
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>
                        {creating
                            ? 'Give your group a name. You’ll get an invite to share with friends.'
                            : initialInviteCode
                              ? 'Your invite code is ready. Confirm to join the Barkada.'
                              : 'Enter the invite code or scan the QR code shared by the owner.'}
                    </DialogDescription>
                </DialogHeader>
                <Form
                    {...(creating ? store.form() : join.form())}
                    className="grid gap-4"
                    onStart={() => setScanning(false)}
                >
                    {({ processing, errors, clearErrors }) => (
                        <>
                            <div className="grid gap-2">
                                <Label htmlFor={field}>
                                    {creating ? 'Barkada name' : 'Invite code'}
                                </Label>
                                <Input
                                    id={field}
                                    name={field}
                                    value={creating ? undefined : inviteCode}
                                    onChange={
                                        creating
                                            ? undefined
                                            : (event) => {
                                                  setInviteCode(
                                                      event.target.value,
                                                  );
                                                  clearErrors(field);
                                              }
                                    }
                                    required
                                    maxLength={creating ? 100 : 16}
                                    minLength={creating ? undefined : 16}
                                    autoComplete="off"
                                    autoCapitalize={
                                        creating ? 'sentences' : 'characters'
                                    }
                                    spellCheck={creating}
                                    className={
                                        creating
                                            ? undefined
                                            : 'font-mono tracking-wider uppercase'
                                    }
                                    placeholder={
                                        creating ? 'Weekend Crew' : undefined
                                    }
                                    aria-invalid={Boolean(errors[field])}
                                    aria-describedby={
                                        errors[field]
                                            ? field + '-error'
                                            : undefined
                                    }
                                />
                                <InputError
                                    id={field + '-error'}
                                    message={errors[field]}
                                />
                            </div>
                            {!creating && (
                                <>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        aria-expanded={scanning}
                                        disabled={processing}
                                        onClick={() => setScanning(!scanning)}
                                    >
                                        <ScanLine />
                                        {scanning
                                            ? 'Close scanner'
                                            : 'Scan QR code'}
                                    </Button>
                                    {scanning && (
                                        <InviteScanner
                                            onScan={(code) => {
                                                setInviteCode(code);
                                                clearErrors(field);
                                                setScanning(false);
                                                submitButton.current?.focus();
                                            }}
                                        />
                                    )}
                                </>
                            )}
                            <Button
                                ref={submitButton}
                                type="submit"
                                disabled={processing}
                            >
                                {processing && <Spinner />}
                                {creating ? 'Create Barkada' : 'Join Barkada'}
                            </Button>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}
