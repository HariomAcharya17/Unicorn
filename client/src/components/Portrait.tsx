/** Charmi's photo in a round frame. */
export default function Portrait() {
  return (
    <span className="mx-auto block aspect-square w-full max-w-[30rem] overflow-hidden rounded-full shadow-[0_30px_70px_-30px_rgb(0_0_0/0.55)]">
      <img src="/charmi.jpg" alt="Charmi Padh, smiling, in a navy blazer and glasses" width={1080} height={1080} className="h-full w-full scale-[1.015] object-cover" />
    </span>
  );
}
