# Spectrometer Result Display System

**Kerri Engineering Works**  
**Customer context:** Brake India plant routing survey  
**Purpose:** Show live spectrometer chemistry on the shop floor so the melt / foundry team can go ahead to the next process step.

This document is the first system design. Plant-specific details still to be confirmed on the survey are listed at the end.

---

## 1. Requirement

The pneumatic sample conveying line already moves the hot sample from the sending station on the melt / foundry floor to the laboratory. In the lab the sample is prepared and analysed on the spectrometer.

The plant now wants the **analysis result to appear live on the shop floor**, where operators are waiting. They should not have to wait for a phone call, a printed slip, or someone walking back from the lab.

The shop floor needs to see, as soon as the lab accepts the result:

- Which sample / heat / furnace the result belongs to
- The chemistry values
- Whether each element is inside the grade specification
- A clear decision: **GO AHEAD**, **CORRECT THE MELT**, or **HOLD**

---

## 2. Operating cycle

1. Melt shop takes a sample from the furnace or ladle.
2. Operator at the sending station enters furnace, heat / ladle number, grade, and sample number, then dispatches the carrier.
3. The sample travels by pneumatic tube to the laboratory.
4. Lab receives the carrier, prepares the sample, and sparks it on the spectrometer.
5. The spectrometer produces the chemistry result.
6. The display system captures that result, checks it against the grade specification, and publishes it to the shop-floor screen assigned to that sending station / furnace.
7. Shop floor sees the live result and proceeds, trims the bath, or holds.

Sample identity is the critical control. A correct chemistry shown against the wrong heat is worse than a delayed result.

---

## 3. System architecture

The system sits **beside** the existing pneumatic conveying line. It does not replace the spectrometer or the lab procedure. It carries the result back to the people waiting on the floor.

```
MELT SHOP                         LABORATORY                         SHOP FLOOR DISPLAY
---------                         ----------                         ------------------
Sending station  --sample-->  Receiving station
Operator HMI                  Sample prep
  furnace / heat / grade      Spectrometer (OES)
  sample number                    |
                                   v
                              Lab computer + database  ---- path ---->  Industrial display
                              Capture + grade check                    GO / CORRECT / HOLD
                              History log                              Chemistry + heat ID
                                                                       Hooter on new result
```

The path from lab to shop floor can be the plant LAN, a dedicated Ethernet cable, fibre, RS-485, plant Wi-Fi, a private radio bridge, an existing PLC or SCADA network, or mobile data as a last path. TCP/IP is the message language. A plant LAN is one option. If the plant has no LAN, Kerri can still join the lab computer and the display by one of the other paths.

### 3.1 Blocks

| Block | Location | Role |
| --- | --- | --- |
| Sending-station HMI | Melt / foundry floor | Create the sample identity before dispatch |
| Lab console | Laboratory | Confirm arrival, watch analysis status, accept or reject the spark |
| Lab computer and database | Laboratory or nearby office | Capture the spectrometer result, store accepted results, apply grade limits, and answer the shop-floor display |
| Shop-floor display | Sending station and/or furnace platform | Large live view of status and chemistry |
| History / supervisor view | Lab or office | Search past heats, reprints, audit |

A dedicated Kerri PC is optional. The capture, database, and display-read jobs can run on an existing lab PC, a plant server, or a small industrial PC supplied by Kerri.

### 3.2 Why the floor needs its own result screen

Spectrometer makes and software differ from plant to plant. The lab computer reads whichever export the instrument already provides. The shop floor then sees only the heat number, chemistry, and decision. A copied lab screen cannot route results by furnace, hold the last accepted result, or show a large GO AHEAD banner.

---

## 4. Data captured with every result

| Field | Source | Why it is required |
| --- | --- | --- |
| Sample number | Sending station | Unique identity of this carrier trip |
| Heat / ladle number | Sending station | Ties chemistry to the metal waiting on the floor |
| Furnace / line | Sending station | Routes the result to the correct display |
| Grade | Sending station | Selects the specification limits |
| Dispatch time | Sending station | Measures total waiting time |
| Lab receive time | Lab console | Confirms the sample arrived |
| Analysis time | Spectrometer | Time of the accepted spark |
| Element values | Spectrometer | C, Si, Mn, P, S, and other grade elements |
| Spec min / max | Grade master | Used for colour and the go-ahead decision |
| Decision | Result server | GO AHEAD / CORRECT THE MELT / HOLD |
| Lab operator | Lab console | Who accepted the result |

---

## 5. Shop-floor display behaviour

The display is meant to be read from a few metres away, in a hot and dusty shop. Type is large. Status is shown in words and colour.

| State | What the floor sees |
| --- | --- |
| Idle | Waiting for next sample |
| Sample sent | Heat number, “sample in transit” |
| In lab | “Sample received, preparation in progress” |
| Analysing | “Spectrometer analysis in progress” |
| Result ready | Full chemistry, in-spec / out-of-spec colours, decision banner |
| Link lost | Last good result plus a clear “display link lost” warning |

Colour rule on each element:

- **Green:** inside grade limits
- **Amber:** below minimum
- **Red:** above maximum

Decision rule:

- **GO AHEAD** if every controlled element is inside limits
- **CORRECT THE MELT** if one or more elements are out of limits and the lab has accepted the result
- **HOLD** if the lab rejects the spark, the sample identity does not match, or the result is incomplete

A hooter or beacon sounds when a new accepted result arrives, so the floor does not have to stare at the screen.

The last accepted result stays on screen until the next sample for that station is dispatched. The floor should never be left looking at a blank screen after a result has been shown.

---

## 6. Laboratory behaviour

The spectrometer result is captured automatically. The chemist still confirms two things before the floor is told to go ahead:

1. The sample on the bench is the same sample identity that was dispatched.
2. The spark is acceptable (good burn, not a reject that needs a re-spark).

This confirmation step protects the melt shop from acting on a wrong or bad analysis. If Brake India later wants fully automatic release, that can be enabled per grade after the plant accepts the risk.

If a spark is rejected, the shop-floor display stays on **ANALYSING** or moves to **HOLD / RE-SPARK**, and does not show a go-ahead.

---

## 7. Grade master

Limits are stored by grade, not hard-wired into the display. Typical grey-iron control elements for a brake-foundry melt are C, Si, Mn, P, S, and carbon equivalent. SG iron grades also need Mg and residual elements as specified by the plant.

The prototype uses representative grey-iron and SG-iron windows for demonstration. Final limits must come from Brake India’s metallurgy / quality department.

---

## 8. Network and hardware

Recommended first installation:

- Lab computer and database, using an existing lab PC, a plant server, or a Kerri-supplied industrial PC
- One industrial display at the sending station, readable in shop lighting, with a small PC behind the screen if the display is a monitor
- Optional second display at the furnace / pouring platform
- Plant LAN if it already reaches lab and melt shop
- If there is no LAN: dedicated copper Ethernet, copper with a switch, optical fibre, RS-485, plant Wi-Fi, private radio bridge, existing PLC or SCADA network, or mobile 4G / 5G as a last path
- Copper Ethernet for a short indoor run; a switch to join 100-metre copper hops; fibre for a long, outdoor, or electrically noisy route
- Isolated plant path wherever possible; the system can run entirely inside the plant
- UPS on the lab computer and shop-floor display

Wireless can be used where cabling is impractical, but the design should prefer cable on a foundry floor. A backup radio path can be added if the floor must keep seeing results when the main path fails.

If the plant has more than one sending station, each station gets its own display, and the result is routed by furnace / station ID.

---

## 9. Interfaces to the spectrometer

The lab computer will support the interfaces commonly available on foundry OES instruments. The survey must record which one this plant’s spectrometer actually provides.

1. Result file drop (CSV / XML / TXT) from the spectrometer PC
2. Serial RS-232 / RS-485
3. TCP socket from the spectrometer software
4. Parallel or USB printer capture, if that is the only live output
5. Database or LIMS export, if the lab already stores results electronically

The lab console also allows manual entry as a fallback if the automatic link is down. Manual entry is marked as manual on the history log.

---

## 10. Failure handling

| Failure | System response |
| --- | --- |
| Sample identity missing | Dispatch is blocked until furnace, heat, grade, and sample number are entered |
| Carrier delayed or lost | Shop floor stays on IN TRANSIT; lab can mark “not received” |
| Spectrometer link down | Lab can enter the result manually; display shows MANUAL RESULT |
| Shop-floor display offline | Result is stored; display catches up when the link returns; lab sees DISPLAY OFFLINE |
| Power loss | UPS keeps the last result visible; history is stored on disk |
| Out-of-spec result | Decision is CORRECT THE MELT; go-ahead is not shown |

---

## 11. What Kerri supplies

- Sending-station sample identity HMI, integrated with the conveying station
- Lab console, capture program, database, and grade master
- Lab computer, if the plant does not already have a suitable one
- Shop-floor display hardware and mounting
- Cabling / network design between lab and shop floor
- Installation, commissioning, and operator training
- Result history for the lab and supervisors

The spectrometer itself remains the plant’s laboratory instrument. Kerri’s scope is the live return path of the result to the shop floor, together with the sample conveying line.

---

## 12. Prototype in this folder

The files in `display-system/` are a working demonstration of the operating cycle:

- `index.html` — overview and links
- `transfer.html` — full plain-language explanation of how the result moves from lab to shop floor
- `vizag-visit.html` — data-transfer and display-connection questions for a Vizag Steel plant that already has this display system, including the QE path: spectrometer PC software, Transmit button, IT server, plant LAN, and the spectrometer-to-PC protocol
- `vizag-it-dossier.html` — IT meeting questions for the Vizag Steel display path: current system, spectrometer-to-PC protocol, Transmit, IT server, display reading, LAN access, and failure
- `budget-no-lan.html` — editable conservative Brakes India estimate when the plant has no LAN and Kerri supplies the full path
- `budget-lan.html` — editable conservative Brakes India estimate when the plant LAN is already available
- `sending.html` — melt-shop sending station
- `lab.html` — laboratory console
- `shopfloor.html` — live shop-floor display
- `history.html` — accepted result history

Open two or three windows side by side. Dispatch a sample on the sending station, receive and analyse it in the lab, and watch the shop-floor display change live.

The prototype uses the browser’s local storage so the screens can talk to each other on one computer. The plant system will use the lab computer, database, path from lab to shop floor, and industrial displays described above.

---

## 13. Survey items still needed from Brake India

These do not change the architecture. They size the hardware and the spectrometer interface.

1. Exact plant and shop (which foundry / melt shop)
2. Number of furnaces, sending stations, and displays required
3. Distance and cable route from lab to each display location
4. Spectrometer make, model, and available output (file, serial, LAN, printer)
5. Whether a LIMS or plant quality system already stores results
6. Grade list and official min / max limits
7. Whether the floor wants chemistry only, or also alloy-addition advice
8. Whether lab confirmation is mandatory before go-ahead
9. Existing plant LAN, Wi-Fi, or control-network availability between lab and melt shop, and which no-LAN path the plant will allow
10. Preferred display type: industrial monitor, or large LED element board
