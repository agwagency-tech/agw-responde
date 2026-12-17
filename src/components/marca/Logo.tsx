import Image from "next/image";

/** Logo de AGW Responde: el dial en verde y el nombre. */
export function Logo({ sobreVerde = false, conNombre = true }: { sobreVerde?: boolean; conNombre?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Image
        src={sobreVerde ? "/brand/logo-dial-sobre-verde.svg" : "/brand/logo-dial.svg"}
        alt=""
        width={28}
        height={28}
        priority
      />
      {conNombre && (
        <span className={`text-lg font-semibold tracking-tight ${sobreVerde ? "text-white" : "text-tinta"}`}>
          AGW Responde
        </span>
      )}
    </span>
  );
}
