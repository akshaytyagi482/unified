"use client";

import { useEffect, useRef, useState } from "react";
import { Video, VideoOff, Mic, MicOff } from "lucide-react";

/**
 * Party stage — peer-to-peer cam/mic for watch parties (the concept mockup's
 * webcam grid). Pure WebRTC mesh: media flows directly between browsers; the
 * socket server only relays signaling. Capped at 8 on stage because every
 * publisher uploads to every other peer. Low-res video keeps uplinks sane.
 *
 * Known reality: ~10-15% of users behind strict NATs won't connect with STUN
 * alone (no paid TURN relay) — they stay in text chat.
 */

const ICE = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] };
const VIDEO = { width: { ideal: 320 }, height: { ideal: 240 }, frameRate: { max: 15 } };

function Tile({ stream, label, isSelf, muted }) {
  return (
    <div className="relative overflow-hidden rounded-lg" style={{ background: "#000", aspectRatio: "4/3" }}>
      {stream && stream.getVideoTracks().some((t) => t.enabled) ? (
        <video
          autoPlay
          playsInline
          muted={isSelf || muted}
          ref={(el) => { if (el && el.srcObject !== stream) el.srcObject = stream; }}
          className="h-full w-full object-cover"
          style={isSelf ? { transform: "scaleX(-1)" } : undefined}
        />
      ) : (
        <>
          {/* voice-only: hidden element still plays the audio */}
          {stream && !isSelf && <video autoPlay playsInline ref={(el) => { if (el && el.srcObject !== stream) el.srcObject = stream; }} className="hidden" />}
          <div className="grid h-full w-full place-items-center" style={{ color: "var(--brand)" }}><Mic size={18} aria-hidden /></div>
        </>
      )}
      <span className="absolute bottom-1 left-1 max-w-[90%] truncate rounded px-1 py-0.5 text-[9px] font-bold" style={{ background: "rgba(0,0,0,.7)", color: "#fff" }}>
        {isSelf ? "You" : label}
      </span>
    </div>
  );
}

export default function PartyStage({ socket, partyId, connected }) {
  const [onStage, setOnStage] = useState(false);
  const [peers, setPeers] = useState([]); // [{sid, name, stream}]
  const [localStream, setLocalStream] = useState(null);
  const [camOn, setCamOn] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [hasCam, setHasCam] = useState(false);
  const [stage, setStage] = useState({ count: 0, cap: 8 });
  const [note, setNote] = useState("");
  const pcs = useRef(new Map()); // sid -> RTCPeerConnection
  const localRef = useRef(null);
  const onStageRef = useRef(false);
  useEffect(() => { onStageRef.current = onStage; }, [onStage]);
  useEffect(() => { localRef.current = localStream; }, [localStream]);

  const flash = (m) => { setNote(m); setTimeout(() => setNote(""), 3500); };

  const newPc = (sid, name) => {
    const pc = new RTCPeerConnection(ICE);
    pcs.current.set(sid, pc);
    for (const track of localRef.current?.getTracks() || []) pc.addTrack(track, localRef.current);
    pc.onicecandidate = (e) => { if (e.candidate) socket.emit("rtc:signal", { partyId, to: sid, data: { candidate: e.candidate } }); };
    pc.ontrack = (e) => {
      const stream = e.streams[0];
      setPeers((rows) => rows.some((p) => p.sid === sid)
        ? rows.map((p) => (p.sid === sid ? { ...p, stream } : p))
        : [...rows, { sid, name, stream }]);
    };
    return pc;
  };

  const dropPeer = (sid) => {
    pcs.current.get(sid)?.close();
    pcs.current.delete(sid);
    setPeers((rows) => rows.filter((p) => p.sid !== sid));
  };

  useEffect(() => {
    if (!socket) return;
    const onPeers = async ({ peers: existing }) => {
      // We're the newcomer: offer to everyone already on stage.
      setOnStage(true);
      for (const p of existing) {
        setPeers((rows) => rows.some((x) => x.sid === p.sid) ? rows : [...rows, { sid: p.sid, name: p.name, stream: null }]);
        const pc = newPc(p.sid, p.name);
        try {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          socket.emit("rtc:signal", { partyId, to: p.sid, data: { sdp: pc.localDescription } });
        } catch {}
      }
    };
    const onPeerJoined = ({ sid, name }) => {
      if (!onStageRef.current) return;
      // Newcomer will send us an offer; just register the name.
      setPeers((rows) => rows.some((x) => x.sid === sid) ? rows : [...rows, { sid, name, stream: null }]);
    };
    const onPeerLeft = ({ sid }) => dropPeer(sid);
    const onSignal = async ({ from, data }) => {
      if (!onStageRef.current) return;
      let pc = pcs.current.get(from);
      try {
        if (data.sdp) {
          if (data.sdp.type === "offer") {
            if (!pc) pc = newPc(from, peersName(from));
            await pc.setRemoteDescription(data.sdp);
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            socket.emit("rtc:signal", { partyId, to: from, data: { sdp: pc.localDescription } });
          } else if (pc) {
            await pc.setRemoteDescription(data.sdp);
          }
        } else if (data.candidate && pc) {
          await pc.addIceCandidate(data.candidate);
        }
      } catch {}
    };
    const peersName = (sid) => { let n = "Friend"; setPeers((rows) => { const hit = rows.find((p) => p.sid === sid); if (hit) n = hit.name; return rows; }); return n; };
    const onStageCount = (s) => setStage(s);
    const onStageFull = ({ cap }) => flash(`The stage is full (${cap}) — text chat still works.`);
    socket.on("rtc:peers", onPeers);
    socket.on("rtc:peer-joined", onPeerJoined);
    socket.on("rtc:peer-left", onPeerLeft);
    socket.on("rtc:signal", onSignal);
    socket.on("rtc:stage-count", onStageCount);
    socket.on("rtc:stage-full", onStageFull);
    return () => {
      socket.off("rtc:peers", onPeers);
      socket.off("rtc:peer-joined", onPeerJoined);
      socket.off("rtc:peer-left", onPeerLeft);
      socket.off("rtc:signal", onSignal);
      socket.off("rtc:stage-count", onStageCount);
      socket.off("rtc:stage-full", onStageFull);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, partyId]);

  const leaveStage = () => {
    socket?.emit("rtc:leave-stage", { partyId });
    for (const sid of [...pcs.current.keys()]) dropPeer(sid);
    localRef.current?.getTracks().forEach((t) => t.stop());
    setLocalStream(null);
    setOnStage(false);
    setPeers([]);
  };
  // Leaving the page/party tears the media down.
  useEffect(() => () => { if (onStageRef.current) leaveStage(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!connected && onStageRef.current) leaveStage(); }, [connected]); // eslint-disable-line react-hooks/exhaustive-deps

  const joinStage = async (withVideo) => {
    if (!socket || !connected) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: withVideo ? VIDEO : false, audio: true });
      setLocalStream(stream);
      localRef.current = stream;
      setHasCam(withVideo);
      setCamOn(withVideo);
      setMicOn(true);
      socket.emit("rtc:join-stage", { partyId });
    } catch (e) {
      flash(e?.name === "NotAllowedError" ? "Camera/mic permission was denied." : "Couldn't start your camera or mic.");
    }
  };
  const toggle = (kind) => {
    const tracks = kind === "cam" ? localRef.current?.getVideoTracks() : localRef.current?.getAudioTracks();
    if (!tracks?.length) return;
    const next = !(kind === "cam" ? camOn : micOn);
    tracks.forEach((t) => { t.enabled = next; });
    (kind === "cam" ? setCamOn : setMicOn)(next);
    // re-render tiles (video visibility keys off track.enabled)
    setLocalStream((s) => s);
  };

  if (!socket || !connected) return null;

  return (
    <div className="card p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold" style={{ color: "var(--muted)" }}>Cameras &amp; voice</h3>
        <span className="font-mono text-[10px]" style={{ color: "var(--muted-2)" }}>{stage.count}/{stage.cap} on stage</span>
      </div>
      {note && <div className="mt-2 text-[11px]" style={{ color: "var(--coral)" }}>{note}</div>}

      {!onStage ? (
        <div className="mt-2">
          <div className="flex gap-2">
            <button onClick={() => joinStage(true)} className="btn-brand flex-1 rounded-lg py-1.5 text-xs"><span className="inline-flex items-center gap-1.5"><Video size={13} aria-hidden /> Join with camera</span></button>
            <button onClick={() => joinStage(false)} className="flex-1 rounded-lg py-1.5 text-xs font-semibold" style={{ border: "1px solid var(--line-2)", color: "var(--brand)" }}><span className="inline-flex items-center gap-1.5"><Mic size={13} aria-hidden /> Voice only</span></button>
          </div>
          <p className="mt-2 text-[10px]" style={{ color: "var(--muted-2)" }}>Peer-to-peer — your video goes straight to your friends, never through our servers.</p>
        </div>
      ) : (
        <>
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            <Tile stream={localStream} isSelf />
            {peers.map((p) => <Tile key={p.sid} stream={p.stream} label={p.name} />)}
          </div>
          <div className="mt-2 flex gap-2">
            {hasCam && <button onClick={() => toggle("cam")} className="flex-1 rounded-lg py-1.5 text-[11px] font-semibold" style={{ border: "1px solid var(--line-2)", color: camOn ? "var(--brand)" : "var(--muted)" }}><span className="inline-flex items-center gap-1.5">{camOn ? <Video size={12} aria-hidden /> : <VideoOff size={12} aria-hidden />} {camOn ? "Cam on" : "Cam off"}</span></button>}
            <button onClick={() => toggle("mic")} className="flex-1 rounded-lg py-1.5 text-[11px] font-semibold" style={{ border: "1px solid var(--line-2)", color: micOn ? "var(--brand)" : "var(--muted)" }}><span className="inline-flex items-center gap-1.5">{micOn ? <Mic size={12} aria-hidden /> : <MicOff size={12} aria-hidden />} {micOn ? "Mic on" : "Muted"}</span></button>
            <button onClick={leaveStage} className="flex-1 rounded-lg py-1.5 text-[11px] font-semibold" style={{ border: "1px solid var(--coral)", color: "var(--coral)" }}>Leave stage</button>
          </div>
        </>
      )}
    </div>
  );
}
