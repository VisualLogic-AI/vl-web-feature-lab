// VL_VERSION:4.4.5
<ServiceDomain-ReaReview>
# Services

SERVICE Investigate(facts(JSON)); RETURN {status:STRING, field:STRING}
-IF facts.artifactHash == null
--RETURN {status:"incomplete", field:"artifactHash"}
-IF facts.artifactHash == ""
--RETURN {status:"incomplete", field:"artifactHash"}
-IF facts.question == null
--RETURN {status:"incomplete", field:"question"}
-IF facts.question == ""
--RETURN {status:"incomplete", field:"question"}
-IF facts.observation == null
--RETURN {status:"incomplete", field:"observation"}
-IF facts.observation == ""
--RETURN {status:"incomplete", field:"observation"}
-IF facts.oracle == null
--RETURN {status:"incomplete", field:"oracle"}
-IF facts.oracle == ""
--RETURN {status:"incomplete", field:"oracle"}
-IF facts.limits == null
--RETURN {status:"incomplete", field:"limits"}
-IF facts.limits == ""
--RETURN {status:"incomplete", field:"limits"}
-RETURN {status:"receipts_present", field:""}

SERVICE Optimize(facts(JSON)); RETURN {status:STRING, field:STRING}
-IF facts.baseline == null
--RETURN {status:"incomplete", field:"baseline"}
-IF facts.baseline == ""
--RETURN {status:"incomplete", field:"baseline"}
-IF facts.profile == null
--RETURN {status:"incomplete", field:"profile"}
-IF facts.profile == ""
--RETURN {status:"incomplete", field:"profile"}
-IF facts.reuseScope == null
--RETURN {status:"incomplete", field:"reuseScope"}
-IF facts.reuseScope == ""
--RETURN {status:"incomplete", field:"reuseScope"}
-IF facts.parity == null
--RETURN {status:"incomplete", field:"parity"}
-IF facts.parity == ""
--RETURN {status:"incomplete", field:"parity"}
-IF facts.measurement == null
--RETURN {status:"incomplete", field:"measurement"}
-IF facts.measurement == ""
--RETURN {status:"incomplete", field:"measurement"}
-RETURN {status:"receipts_present", field:""}

SERVICE Repair(facts(JSON)); RETURN {status:STRING, field:STRING}
-IF facts.reproduction == null
--RETURN {status:"incomplete", field:"reproduction"}
-IF facts.reproduction == ""
--RETURN {status:"incomplete", field:"reproduction"}
-IF facts.owner == null
--RETURN {status:"incomplete", field:"owner"}
-IF facts.owner == ""
--RETURN {status:"incomplete", field:"owner"}
-IF facts.siblings == null
--RETURN {status:"incomplete", field:"siblings"}
-IF facts.siblings == ""
--RETURN {status:"incomplete", field:"siblings"}
-IF facts.oracle == null
--RETURN {status:"incomplete", field:"oracle"}
-IF facts.oracle == ""
--RETURN {status:"incomplete", field:"oracle"}
-IF facts.cleanup == null
--RETURN {status:"incomplete", field:"cleanup"}
-IF facts.cleanup == ""
--RETURN {status:"incomplete", field:"cleanup"}
-RETURN {status:"receipts_present", field:""}

SERVICE ReleaseNotes(facts(JSON)); RETURN {status:STRING, field:STRING}
-IF facts.range == null
--RETURN {status:"incomplete", field:"range"}
-IF facts.range == ""
--RETURN {status:"incomplete", field:"range"}
-IF facts.inventory == null
--RETURN {status:"incomplete", field:"inventory"}
-IF facts.inventory == ""
--RETURN {status:"incomplete", field:"inventory"}
-IF facts.credits == null
--RETURN {status:"incomplete", field:"credits"}
-IF facts.credits == ""
--RETURN {status:"incomplete", field:"credits"}
-IF facts.releasePlease == null
--RETURN {status:"incomplete", field:"releasePlease"}
-IF facts.releasePlease == ""
--RETURN {status:"incomplete", field:"releasePlease"}
-RETURN {status:"receipts_present", field:""}

SERVICE Audit(facts(JSON)); RETURN {status:STRING, field:STRING}
-IF facts.baseline == null
--RETURN {status:"incomplete", field:"baseline"}
-IF facts.baseline == ""
--RETURN {status:"incomplete", field:"baseline"}
-IF facts.negativeControl == null
--RETURN {status:"incomplete", field:"negativeControl"}
-IF facts.negativeControl == ""
--RETURN {status:"incomplete", field:"negativeControl"}
-IF facts.measurement == null
--RETURN {status:"incomplete", field:"measurement"}
-IF facts.measurement == ""
--RETURN {status:"incomplete", field:"measurement"}
-IF facts.rerun == null
--RETURN {status:"incomplete", field:"rerun"}
-IF facts.rerun == ""
--RETURN {status:"incomplete", field:"rerun"}
-RETURN {status:"receipts_present", field:""}

SERVICE Design(facts(JSON)); RETURN {status:STRING, field:STRING}
-IF facts.boundary == null
--RETURN {status:"incomplete", field:"boundary"}
-IF facts.boundary == ""
--RETURN {status:"incomplete", field:"boundary"}
-IF facts.contract == null
--RETURN {status:"incomplete", field:"contract"}
-IF facts.contract == ""
--RETURN {status:"incomplete", field:"contract"}
-IF facts.servedCatalog == null
--RETURN {status:"incomplete", field:"servedCatalog"}
-IF facts.servedCatalog == ""
--RETURN {status:"incomplete", field:"servedCatalog"}
-IF facts.partial == null
--RETURN {status:"incomplete", field:"partial"}
-IF facts.partial == ""
--RETURN {status:"incomplete", field:"partial"}
-IF facts.oracle == null
--RETURN {status:"incomplete", field:"oracle"}
-IF facts.oracle == ""
--RETURN {status:"incomplete", field:"oracle"}
-RETURN {status:"receipts_present", field:""}
</ServiceDomain-ReaReview>
