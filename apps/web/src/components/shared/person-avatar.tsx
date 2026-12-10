import { UserIcon } from "@phosphor-icons/react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const ADDRESS_NAME = /^0x(?:[0-9a-f]{40}|[0-9a-f]{4}…[0-9a-f]{4})$/i;

/** A person's avatar: their image, else a placeholder, else the first letter of the name. */
export function PersonAvatar({
  name,
  image,
  className,
}: {
  name: string;
  image: string | null | undefined;
  className?: string;
}) {
  const nameless = !name || ADDRESS_NAME.test(name);
  return (
    <Avatar className={className}>
      {image ? <AvatarImage src={image} alt="" /> : null}
      <AvatarFallback>
        {nameless ? (
          <UserIcon aria-hidden weight="bold" className="size-1/2 opacity-72" />
        ) : (
          name.slice(0, 1).toUpperCase()
        )}
      </AvatarFallback>
    </Avatar>
  );
}
